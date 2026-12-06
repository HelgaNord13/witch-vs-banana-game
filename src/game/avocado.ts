import { BOUNDS, type Mode } from "./types";
import { TAU, drawBubble } from "./draw";
import { defaultAvocado, drawAvocado, pitBall, type AvocadoPose } from "./drawAvocado";
import { sfx } from "./audio";
import type { EShot, FText } from "./engine";

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const angDiff = (a: number, b: number) => {
  let d = a - b;
  while (d > Math.PI) d -= TAU;
  while (d < -Math.PI) d += TAU;
  return d;
};
const easeOut = (t: number) => 1 - (1 - t) * (1 - t);

const T_SHOOT = ["Держи гуакамоле...", "Мякотка-а...", "Пюре-атака.", "Ловить... не обязательно."];
const T_MELEE = ["Шлёп кожурой.", "Кожурка. Бац.", "Получи... кожурой..."];
const T_PIT = ["Косточка... моя... НА!", "Сейчас будет больно. Без энтузиазма.", "Кость... в ход.", "Это была моя... косточка."];
const T_HURT = ["Ой. Я и так мягкий.", "Не мни меня...", "Я созрел зря.", "Больно... но лень реагировать."];
const T_SIGH = ["Я ещё не весь... почернел.", "Хм. Стало интереснее. Чуть-чуть.", "Ладно... включаю вторую передачу."];
const T_SLIP = ["Банан, ты кожуру разбросал...", "Ох... скользко...", "Почему всегда я..."];
const T_INTRO = ["Я... авокадо. Мне... всё равно.", "Банан попросил зайти. Ну... ладно."];

export interface AvoHost {
  mode: Mode;
  duo: boolean;
  gameState(): "intro" | "playing" | "won" | "lost";
  clock(): number;
  elapsed(): number;
  player(): { x: number; y: number; vx: number; vy: number };
  hurtPlayer(n: number, kx: number, ky: number): boolean;
  slowPlayer(t: number): void;
  pushShot(s: EShot): void;
  burst(
    x: number,
    y: number,
    n: number,
    colors: string[],
    speed: number,
    life: number,
    size: number,
    grav: number,
    kind: "dot" | "star" | "chunk"
  ): void;
  ring(x: number, y: number, maxR: number, dur: number, color: string, width: number, fill?: boolean): void;
  slash(x: number, y: number, ang: number, color: string, r: number): void;
  addText(x: number, y: number, text: string, color: string, size: number): FText;
  shake(n: number): void;
  addSpecial(n: number): void;
  shoveFrom(x: number, y: number, R: number, force: number): void;
  clearShots(): void;
  onDown(): void;
}

export type AState = "intro" | "chase" | "melee" | "shoot" | "pit" | "dizzy" | "sigh" | "dead";

const MELEE_W = [0, 0.55, 0.48, 0.4];
const CAST = [0, 2.0, 1.8, 1.5];
const PIT_R = [0, 125, 132, 140];
const INTERRUPT = [0, 70, 85, 100];
const LAND = 0.25;
const RET_T = 0.45;

export class Avocado {
  x: number;
  y: number;
  vx = 0;
  vy = 0;
  hp: number;
  lagHp: number;
  maxHp: number;
  st: AState = "intro";
  stT = 0;
  face: 1 | -1 = -1;
  phase = 1;
  flash = 0;
  hurtT = 0;
  slowT = 0;
  atkTimer = 1.8;
  meleeCd = 1.2;
  pitCd = 5;
  dizzyDur = 1.5;
  dizzyKind: "dizzy" | "slip" | "tired" = "dizzy";
  done = false;
  stage = 0;
  spin = 0;
  air = 0;
  squash = 0;
  bubble: { text: string; t: number; dur: number } | null = null;
  lastTalk = -10;
  aimAng = Math.PI;
  tx = 0;
  ty = 0;
  pitOut: 0 | 1 | 2 = 0;
  pitScale = 1;
  pitGround = false;
  pitX = 0;
  pitY = 0;
  pitR = 30;
  pitRet = 0;
  retX = 0;
  retY = 0;
  castDmg = 0;
  private danced = false;
  private dmgText: FText | null = null;
  private pose: AvocadoPose = defaultAvocado();
  private h: AvoHost;

  constructor(h: AvoHost, x: number, y: number, hp: number) {
    this.h = h;
    this.x = x;
    this.y = y;
    this.hp = hp;
    this.lagHp = hp;
    this.maxHp = hp;
    this.say(h.duo ? "Привет... Я с другом." : pick(T_INTRO), 2.3);
  }

  /* ------------------------------- helpers ------------------------------- */

  say(text: string, dur = 1.8) {
    this.bubble = { text, t: 0, dur };
    this.lastTalk = this.h.clock();
  }

  private setSt(st: AState) {
    this.st = st;
    this.stT = 0;
    this.done = false;
    this.stage = 0;
  }

  private dropPit() {
    // the pit falls to the ground at his feet
    this.pitGround = true;
    this.pitX = this.x + this.face * 14;
    this.pitY = this.y + 8;
    this.pitR = 19 * this.pitScale;
    this.pitOut = 2;
  }

  private setDizzy(dur: number, kind: "dizzy" | "slip" | "tired") {
    if (this.pitOut === 1) this.dropPit();
    this.setSt("dizzy");
    this.dizzyDur = dur;
    this.dizzyKind = kind;
  }

  center() {
    return { x: this.x, y: this.y - 40 };
  }

  private cooldown() {
    return ([0, 2.3, 1.8, 1.4][this.phase] + rnd(0, 0.9)) * (this.h.duo ? 1.25 : 1) * (this.h.mode === "escape" ? 0.85 : 1);
  }

  private enterSigh() {
    const h = this.h;
    if (this.pitOut === 1) this.dropPit();
    this.setSt("sigh");
    this.say(pick(T_SIGH), 2.2);
    sfx.sigh();
    h.shake(14);
    h.ring(this.x, this.y - 20, 230, 0.7, "#9ab04a", 12, false);
    h.burst(this.x, this.y - 60, 26, ["#b6c76a", "#e3ecb0", "#7f9a3a"], 280, 0.8, 6, 0, "star");
    h.shoveFrom(this.x, this.y, 230, 700);
    h.clearShots();
  }

  /* -------------------------------- update -------------------------------- */

  update(dt: number) {
    const h = this.h;
    const p = h.player();
    const gs = h.gameState();
    this.stT += dt;
    this.flash = Math.max(0, this.flash - dt);
    this.hurtT = Math.max(0, this.hurtT - dt);
    this.slowT = Math.max(0, this.slowT - dt);
    this.meleeCd = Math.max(0, this.meleeCd - dt);
    if (gs === "playing" && this.st !== "pit") this.pitCd -= dt;
    this.squash += (0 - this.squash) * Math.min(1, dt * 10);
    this.lagHp += (this.hp - this.lagHp) * Math.min(1, dt * 3);
    if (this.lagHp < this.hp) this.lagHp = this.hp;
    if (this.bubble) {
      this.bubble.t += dt;
      if (this.bubble.t > this.bubble.dur) this.bubble = null;
    }
    if (this.pitRet > 0) {
      this.pitRet -= dt;
      if (this.pitRet <= 0) {
        this.pitRet = 0;
        this.pitOut = 0;
        this.pitScale = 1;
        h.burst(this.x, this.y - 55, 8, ["#c98f52", "#fff"], 140, 0.4, 4, 0, "star");
      }
    }

    const dx = p.x - this.x;
    const dy = p.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    const escape = h.mode === "escape";
    const spdMul = (this.slowT > 0 ? 0.55 : 1) * (escape ? 1.1 : 1);
    const chaseSpeed = [0, 85, 105, 125][this.phase] * spdMul;

    // wilting aura
    if (this.st !== "dead" && Math.random() < dt * 4) {
      h.burst(this.x + rnd(-26, 26), this.y - rnd(20, 110), 1, ["#9aa04a", "#7f8a3a", "#b8b86a"], 22, 0.9, 4, -40, "dot");
    }

    if (this.st === "intro" && gs === "playing") {
      this.setSt("chase");
      this.atkTimer = 1.8;
    }

    // victory shuffle after the player lost
    if (gs === "lost" && this.st !== "dead") {
      if (!this.danced) {
        this.danced = true;
        if (this.pitOut === 1) this.dropPit();
        this.say("Я победил... ура... без энтузиазма.", 3);
      }
      this.vx *= 0.9;
      this.vy *= 0.9;
      this.face = dx >= 0 ? 1 : -1;
      this.air = Math.abs(Math.sin(h.clock() * 5)) * 14;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      return;
    }

    if (escape && gs === "playing" && this.st === "chase") {
      const np = h.elapsed() < 20 ? 1 : h.elapsed() < 40 ? 2 : 3;
      if (np > this.phase) {
        this.phase = np;
        this.enterSigh();
      }
    }

    switch (this.st) {
      case "intro": {
        this.face = dx >= 0 ? 1 : -1;
        break;
      }
      case "chase": {
        this.face = dx >= 0 ? 1 : -1;
        const far = escape ? 250 : 330;
        const near = escape ? 150 : 210;
        let tvx = 0;
        let tvy = 0;
        if (dist > far) {
          tvx = (dx / dist) * chaseSpeed;
          tvy = (dy / dist) * chaseSpeed;
        } else if (dist < near) {
          tvx = (-dx / dist) * chaseSpeed * 0.8;
          tvy = (-dy / dist) * chaseSpeed * 0.8;
        }
        const f = Math.min(1, dt * 3);
        this.vx += (tvx - this.vx) * f;
        this.vy += (tvy - this.vy) * f;
        this.atkTimer -= dt;
        if (dist < 150 && this.meleeCd <= 0) {
          this.setSt("melee");
          this.aimAng = Math.atan2(dy, dx);
          this.say(pick(T_MELEE), 1.2);
        } else if (this.atkTimer <= 0) {
          this.chooseAttack();
        }
        if (dist < 46) h.hurtPlayer(1, (dx / dist) * 420, (dy / dist) * 420);
        break;
      }
      case "melee": {
        const w = MELEE_W[this.phase];
        this.vx *= Math.max(0, 1 - dt * 8);
        this.vy *= Math.max(0, 1 - dt * 8);
        if (this.stT < w - 0.2) this.aimAng = Math.atan2(dy, dx);
        this.face = Math.cos(this.aimAng) >= 0 ? 1 : -1;
        if (this.stT >= w && !this.done) {
          this.done = true;
          h.slash(this.x, this.y - 30, this.aimAng, "#b6c76a", 150);
          h.shake(5);
          sfx.whip();
          const ang = Math.atan2(dy, dx);
          if (dist < 165 && Math.abs(angDiff(ang, this.aimAng)) < 0.95) {
            h.hurtPlayer(1, Math.cos(this.aimAng) * 600, Math.sin(this.aimAng) * 600);
          }
        }
        if (this.stT >= w + 0.6) {
          this.setSt("chase");
          this.meleeCd = 2.0;
        }
        break;
      }
      case "shoot": {
        const wind = [0, 0.6, 0.5, 0.4][this.phase];
        const volleys = [0, 2, 2, 3][this.phase];
        const gap = 0.6;
        this.vx *= Math.max(0, 1 - dt * 8);
        this.vy *= Math.max(0, 1 - dt * 8);
        this.face = dx >= 0 ? 1 : -1;
        const k = Math.floor((this.stT - wind) / gap) + 1;
        if (this.stT >= wind && k > this.stage && this.stage < volleys) {
          this.stage++;
          const n = [0, 3, 4, 5][this.phase];
          const ang = Math.atan2(dy, dx);
          for (let i = 0; i < n; i++) {
            const a = ang + (i - (n - 1) / 2) * 0.2;
            const sp = (240 + this.phase * 20) * rnd(0.92, 1.08);
            h.pushShot({
              x: this.x + Math.cos(a) * 40,
              y: this.y - 10 + Math.sin(a) * 10,
              vx: Math.cos(a) * sp,
              vy: Math.sin(a) * sp,
              life: 4.5,
              rot: rnd(0, TAU),
              kind: "avo",
            });
          }
          sfx.avoShoot();
          h.burst(this.x + Math.cos(ang) * 44, this.y - 50, 8, ["#b6c76a", "#e3ecb0"], 150, 0.4, 4, 200, "dot");
        }
        if (this.stT >= wind + volleys * gap + 0.4) {
          this.setSt("chase");
          this.atkTimer = this.cooldown();
        }
        break;
      }
      case "pit": {
        const cast = CAST[this.phase] * (h.duo ? 1.1 : 1);
        this.face = dx >= 0 ? 1 : -1;
        this.vx *= Math.max(0, 1 - dt * 8);
        this.vy *= Math.max(0, 1 - dt * 8);
        if (this.stT < cast) {
          this.pitScale = 1 + 1.4 * (this.stT / cast);
          if (this.stT < cast - 0.8) {
            this.tx = clamp(p.x + p.vx * 0.15, BOUNDS.minX + 20, BOUNDS.maxX - 20);
            this.ty = clamp(p.y + p.vy * 0.15, BOUNDS.minY, BOUNDS.maxY);
          } else if (this.stage === 0) {
            this.stage = 1;
            sfx.tick();
          }
        } else if (this.stT < cast + LAND) {
          this.pitOut = 2;
        } else if (!this.done) {
          this.done = true;
          const R = PIT_R[this.phase];
          this.pitGround = true;
          this.pitX = this.tx;
          this.pitY = this.ty;
          this.pitR = 19 * this.pitScale;
          h.shake(30);
          sfx.pitSlam();
          h.ring(this.tx, this.ty - 10, R, 0.55, "#c8a05a", 18, true);
          h.ring(this.tx, this.ty - 10, R * 0.6, 0.38, "#fff", 6);
          h.burst(this.tx, this.ty - 10, 34, ["#85521f", "#c98f52", "#b6c76a", "#4a2a10"], 420, 0.8, 7, 500, "chunk");
          const d2 = Math.hypot(p.x - this.tx, p.y - this.ty);
          if (d2 < R) {
            const l = d2 || 1;
            h.hurtPlayer(3, ((p.x - this.tx) / l) * 900, ((p.y - this.ty) / l) * 900);
          }
          this.pitCd = [0, 10, 8.5, 7][this.phase] + rnd(0, 1.5);
          this.setDizzy([0, 2.3, 2.1, 1.9][this.phase], "tired");
          this.say("Ох... косточка... отдышусь...", 1.8);
        }
        break;
      }
      case "dizzy": {
        this.vx *= Math.max(0, 1 - dt * 3.5);
        this.vy *= Math.max(0, 1 - dt * 3.5);
        if (this.dizzyKind === "slip") {
          this.spin += dt * 16;
          this.air = this.stT < 0.5 ? Math.abs(Math.sin((this.stT / 0.5) * Math.PI)) * 40 : 0;
        } else {
          this.air = 0;
        }
        if (this.stT >= this.dizzyDur) {
          this.spin = 0;
          this.air = 0;
          if (this.pitGround) {
            this.pitGround = false;
            this.pitRet = RET_T;
            this.retX = this.pitX;
            this.retY = this.pitY;
          }
          this.setSt("chase");
          this.atkTimer = 1.0;
        }
        break;
      }
      case "sigh": {
        this.vx *= Math.max(0, 1 - dt * 8);
        this.vy *= Math.max(0, 1 - dt * 8);
        this.face = dx >= 0 ? 1 : -1;
        if (this.stT >= 1.3) {
          this.setSt("chase");
          this.atkTimer = 1.2;
        }
        break;
      }
      case "dead": {
        this.vx *= Math.max(0, 1 - dt * 4);
        this.vy *= Math.max(0, 1 - dt * 4);
        break;
      }
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.x = clamp(this.x, BOUNDS.minX + 24, BOUNDS.maxX - 24);
    // keep the tall sprite (and the pit he lifts) clear of the HUD
    this.y = clamp(this.y, Math.max(BOUNDS.minY, 215), BOUNDS.maxY);
  }

  private chooseAttack() {
    const h = this.h;
    if (this.pitCd <= 0 && h.gameState() === "playing") {
      this.setSt("pit");
      this.castDmg = 0;
      this.pitOut = 1;
      this.pitScale = 1;
      const p = h.player();
      this.tx = p.x;
      this.ty = p.y;
      this.say(pick(T_PIT), 1.9);
      sfx.pitCharge();
    } else {
      this.setSt("shoot");
      this.say(pick(T_SHOOT), 1.4);
    }
  }

  /* -------------------------------- damage -------------------------------- */

  damage(
    amount: number,
    o: { kx?: number; ky?: number; stun?: number; gain?: number; silent?: boolean; soft?: boolean } = {}
  ): boolean {
    const h = this.h;
    if (this.st === "intro" || this.st === "sigh" || this.st === "dead") return false;
    const vuln = this.st === "dizzy";
    const kmul = this.st === "pit" ? 0.25 : 1;
    this.vx += (o.kx ?? 0) * kmul;
    this.vy += (o.ky ?? 0) * kmul;
    if (!o.soft) {
      this.flash = 0.12;
      this.hurtT = 0.18;
    }
    h.addSpecial(o.gain ?? 3);

    // enough damage while charging the pit interrupts the cast
    if (this.st === "pit" && this.stT < CAST[this.phase] * (h.duo ? 1.1 : 1)) {
      this.castDmg += amount;
      if (this.castDmg >= INTERRUPT[this.phase]) this.interrupt();
    }

    if (h.mode === "escape") {
      this.slowT = Math.max(this.slowT, 1.6);
      if (!o.silent && Math.random() < 0.18) h.addText(this.x, this.y - 150, "Замедлен!", "#9ad7ff", 16);
    } else {
      const dmg = Math.round(amount * (vuln ? 1.5 : 1));
      this.hp = Math.max(0, this.hp - dmg);
      if (!o.silent) {
        const lt = this.dmgText;
        if (lt && lt.t < 0.5) {
          lt.acc = (lt.acc ?? 0) + dmg;
          lt.text = `${lt.acc}${vuln ? "!" : ""}`;
          lt.t = Math.min(lt.t, 0.25);
          lt.size = Math.min(34, 20 + lt.acc * 0.12);
          if (vuln) lt.color = "#ffd23f";
        } else {
          const t = h.addText(this.x - 50 + rnd(-6, 6), this.y - 100, `${dmg}${vuln ? "!" : ""}`, vuln ? "#ffd23f" : "#fff", vuln ? 26 : 20);
          t.acc = dmg;
          this.dmgText = t;
        }
      }
    }
    if (o.stun && o.stun > 0) this.setDizzy(o.stun, "dizzy");
    if (h.mode === "fight") {
      if (this.hp <= 0) {
        this.die();
        return true;
      }
      const ratio = this.hp / this.maxHp;
      const np = ratio > 0.66 ? 1 : ratio > 0.33 ? 2 : 3;
      if (np > this.phase) {
        this.phase = np;
        this.enterSigh();
        return true;
      }
    }
    if (!o.silent && h.clock() - this.lastTalk > 2.5 && Math.random() < 0.14) this.say(pick(T_HURT), 1.5);
    return true;
  }

  private interrupt() {
    const h = this.h;
    this.pitCd = 6 + rnd(0, 1.5);
    this.setDizzy(1.8, "tired");
    this.say("Ой... уронил косточку на ногу...", 2);
    h.addText(this.x, this.y - 160, "СОРВАНО!", "#9ad7ff", 24);
    h.shake(8);
    sfx.crit();
  }

  canSlip() {
    return this.st === "chase" && this.h.gameState() === "playing";
  }

  slip(px: number, py: number) {
    const h = this.h;
    sfx.bananaSlip();
    h.shake(8);
    h.addText(this.x, this.y - 160, "СКОЛЬЗКО!", "#ffe135", 22);
    h.burst(px, py - 6, 14, ["#ffe135", "#fff6a0"], 200, 0.5, 5, 300, "chunk");
    if (h.mode === "fight") {
      const alive = this.damage(14, { gain: 12, silent: true });
      if (!alive || this.st === "dead") return;
      h.addText(this.x, this.y - 130, "14", "#ffd23f", 24);
    } else {
      h.addSpecial(12);
    }
    if (this.st === "dead" || this.st === "sigh") return;
    this.setDizzy(1.9, "slip");
    this.say(pick(T_SLIP), 1.8);
  }

  onEscapeWin() {
    this.setDizzy(999, "tired");
    this.say("Всё... я устал... мне и так лень...", 3);
  }

  private die() {
    const h = this.h;
    if (this.pitOut === 1) this.dropPit();
    this.setSt("dead");
    this.pitRet = 0;
    this.pitOut = 2;
    this.pitGround = true;
    this.pitX = this.x - this.face * 82;
    this.pitY = this.y + 8;
    this.pitR = 32;
    this.say("Я... не доспел...", 3);
    sfx.crit();
    h.burst(this.x, this.y - 70, 60, ["#a3bf58", "#d9eb92", "#6f8a34", "#fff"], 480, 1.2, 7, 500, "chunk");
    h.burst(this.x, this.y - 70, 24, ["#e3ecb0", "#fff", "#ffe97a"], 400, 1.2, 7, 0, "star");
    h.onDown();
  }

  /* -------------------------------- render -------------------------------- */

  drawGround(ctx: CanvasRenderingContext2D) {
    const h = this.h;
    // melee telegraph (peel whip sector)
    if (this.st === "melee" && this.stT < MELEE_W[this.phase] + 0.04) {
      const w = MELEE_W[this.phase];
      const prog = clamp(this.stT / w, 0, 1);
      const a = this.aimAng;
      ctx.save();
      ctx.fillStyle = `rgba(160,210,70,${0.1 + 0.2 * prog})`;
      ctx.strokeStyle = "rgba(200,240,100,.9)";
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.moveTo(this.x, this.y - 5);
      ctx.arc(this.x, this.y - 5, 165, a - 0.95, a + 0.95);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = `rgba(190,240,80,${0.15 + 0.3 * prog})`;
      ctx.beginPath();
      ctx.moveTo(this.x, this.y - 5);
      ctx.arc(this.x, this.y - 5, 165 * prog, a - 0.95, a + 0.95);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // pit telegraph
    const cast = CAST[this.phase] * (h.duo ? 1.1 : 1);
    if (this.st === "pit" && this.stT < cast + LAND) {
      const R = PIT_R[this.phase];
      const prog = clamp(this.stT / cast, 0, 1);
      const locked = this.stT >= cast - 0.8;
      ctx.save();
      ctx.fillStyle = `rgba(255,${locked ? 60 : 170},40,${0.1 + 0.26 * prog})`;
      ctx.strokeStyle = locked ? "rgba(255,70,40,1)" : "rgba(255,200,70,.95)";
      ctx.lineWidth = locked ? 5 : 3.5;
      ctx.setLineDash(locked ? [] : [14, 10]);
      ctx.beginPath();
      ctx.arc(this.tx, this.ty - 10, R, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = `rgba(255,70,30,${0.25 + 0.3 * prog})`;
      ctx.beginPath();
      ctx.arc(this.tx, this.ty - 10, R * prog, 0, TAU);
      ctx.fill();
      // crosshair + pit shadow
      ctx.strokeStyle = "rgba(255,255,255,.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(this.tx - 18, this.ty - 10);
      ctx.lineTo(this.tx + 18, this.ty - 10);
      ctx.moveTo(this.tx, this.ty - 28);
      ctx.lineTo(this.tx, this.ty + 8);
      ctx.stroke();
      ctx.fillStyle = "rgba(0,0,0,.35)";
      ctx.beginPath();
      ctx.ellipse(this.tx, this.ty, 34 * this.pitScale * 0.5 * (0.5 + prog), 10 * (0.5 + prog), 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    // pit lying on the ground
    if (this.pitGround) {
      const r = this.pitR;
      ctx.fillStyle = "rgba(0,0,0,.35)";
      ctx.beginPath();
      ctx.ellipse(this.pitX, this.pitY + 2, r * 1.05, r * 0.38, 0, 0, TAU);
      ctx.fill();
      pitBall(ctx, this.pitX, this.pitY - r * 0.72, r, 0);
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    const h = this.h;
    const p = h.player();
    const t = h.clock();
    const pose = this.pose;
    const dx = p.x - this.x;
    const dy = p.y - this.y;
    const l = Math.hypot(dx, dy) || 1;
    pose.t = t;
    pose.face = this.face;
    pose.lookX = dx / l;
    pose.lookY = dy / l;
    pose.flash = this.flash > 0 ? 1 : 0;
    pose.phase = this.phase;
    const sp = Math.hypot(this.vx, this.vy);
    pose.moving = this.st === "chase" ? clamp(sp / 90, 0, 1.2) : 0;
    pose.speed = 1;
    pose.windup = 0;
    pose.pitGlow = 0;
    pose.armL = 0;
    pose.armR = 0;
    pose.mouth = 0;
    pose.mood = this.hurtT > 0 ? "hurt" : "grumpy";
    pose.lean = 0;
    pose.air = this.air;
    pose.rot = 0;
    pose.spin = 0;
    pose.squash = this.squash;
    pose.stars = false;
    pose.pit = this.pitOut;
    pose.pitScale = this.pitScale;
    const idle = Math.PI / 2 - 0.2 + Math.sin(t * 2.2) * 0.08;
    pose.peel = idle;
    pose.peelBend = 10 + Math.sin(t * 5) * 4;

    switch (this.st) {
      case "intro":
        pose.mouth = 0;
        break;
      case "chase":
        pose.lean = 0.04;
        break;
      case "melee": {
        const w = MELEE_W[this.phase];
        if (this.stT < w) {
          const u = easeOut(clamp(this.stT / w, 0, 1));
          pose.peel = idle + (-2.3 - idle) * u;
          pose.peelBend = -6;
          pose.armR = u;
          pose.lean = -0.12 * u;
          pose.windup = u * 0.6;
        } else {
          const u = clamp((this.stT - w) / 0.16, 0, 1);
          pose.peel = -2.3 + 2.6 * easeOut(u);
          pose.peelBend = -14 * (1 - u) + 8 * u;
          pose.armR = 1 - 0.6 * u;
          pose.lean = 0.18;
        }
        pose.mouth = 0.4;
        break;
      }
      case "shoot": {
        const wind = [0, 0.6, 0.5, 0.4][this.phase];
        pose.armR = this.stT < wind ? clamp(this.stT / wind, 0, 1) * 0.7 : 0.3;
        pose.armL = pose.armR * 0.6;
        pose.mouth = 0.5 + 0.3 * Math.sin(t * 20);
        pose.lean = this.stT > wind ? 0.12 : -0.05;
        break;
      }
      case "pit": {
        const cast = CAST[this.phase] * (h.duo ? 1.1 : 1);
        const u = clamp(this.stT / cast, 0, 1);
        pose.armL = pose.armR = 1;
        pose.peel = Math.PI / 2 + Math.sin(t * 6) * 0.15;
        pose.peelBend = 6;
        pose.windup = Math.min(1, u * 1.2);
        pose.pitGlow = Math.min(1, u * 1.1);
        pose.mouth = 0.3 + 0.4 * u;
        pose.lean = -0.04;
        if (this.stT >= cast) {
          pose.armL = pose.armR = 0.2;
          pose.lean = 0.2;
        }
        break;
      }
      case "dizzy":
        if (this.dizzyKind === "tired") {
          pose.mood = "tired";
          pose.lean = 0.22;
          pose.armL = pose.armR = 0.05;
        } else {
          pose.mood = "dizzy";
          pose.stars = this.dizzyKind === "dizzy";
          pose.spin = this.spin;
          pose.armL = pose.armR = 0.15 + 0.1 * Math.sin(t * 6);
        }
        break;
      case "sigh":
        pose.mood = "tired";
        pose.mouth = 0.8;
        pose.armL = pose.armR = 0.3 + 0.1 * Math.sin(t * 4);
        pose.windup = 0.4;
        break;
      case "dead": {
        const u = clamp(this.stT / 0.9, 0, 1);
        pose.mood = "dizzy";
        pose.rot = -easeOut(u) * (Math.PI / 2) * this.face;
        pose.air = -easeOut(u) * 52;
        pose.stars = this.stT > 0.9;
        pose.armL = pose.armR = 0;
        pose.peel = Math.PI / 2 + 0.2;
        break;
      }
    }
    if (h.gameState() === "lost" && this.st !== "dead") {
      pose.armL = pose.armR = 0.8;
      pose.mood = "grumpy";
      pose.mouth = 0.2;
      pose.flash = 0;
    }
    drawAvocado(ctx, this.x, this.y, pose, 0.95);
  }

  drawAir(ctx: CanvasRenderingContext2D) {
    const h = this.h;
    const cast = CAST[this.phase] * (h.duo ? 1.1 : 1);
    if (this.st === "pit" && this.stT >= cast && this.stT < cast + LAND) {
      const f = (this.stT - cast) / LAND;
      const r = 19 * this.pitScale;
      const yy = this.ty - r * 0.72 - (1 - f * f) * 520;
      ctx.save();
      ctx.strokeStyle = "rgba(255,170,60,.5)";
      ctx.lineWidth = r * 0.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(this.tx, yy - r * 2.6);
      ctx.lineTo(this.tx, yy - r);
      ctx.stroke();
      ctx.restore();
      pitBall(ctx, this.tx, yy, r, 0.7);
    }
    if (this.pitRet > 0) {
      const u = 1 - this.pitRet / RET_T;
      const sx = this.retX;
      const sy = this.retY - this.pitR * 0.72;
      const ex = this.x;
      const ey = this.y - 57;
      const px = sx + (ex - sx) * u;
      const py = sy + (ey - sy) * u - Math.sin(Math.PI * u) * 80;
      pitBall(ctx, px, py, this.pitR + (19 - this.pitR) * u, 0.3);
    }
  }

  drawBubble(ctx: CanvasRenderingContext2D) {
    const b = this.bubble;
    if (!b) return;
    const u = b.t / b.dur;
    const a = u < 0.08 ? u / 0.08 : u > 0.85 ? (1 - u) / 0.15 : 1;
    drawBubble(ctx, b.text, this.x, this.y - 168 - this.air * 0.6 - (this.pitOut === 1 ? 70 : 0), clamp(a, 0, 1));
  }
}
