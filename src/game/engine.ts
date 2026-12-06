import { ARENA_H, ARENA_W, SKINS, nextSkin, type GameResult, type Mode, type Opponent, type SkinId } from "./types";
import { initAudio, isMuted, setMuted, sfx } from "./audio";
import { Avocado, type AvoHost } from "./avocado";
import { drawAvoChunk } from "./drawAvocado";
import {
  TAU,
  createBackground,
  defaultBanana,
  defaultChar,
  drawBanana,
  drawBubble,
  drawCharacter,
  drawHeart,
  drawMiniBanana,
  drawPeel,
  drawPoop,
  drawStar,
  drawBaby,
  drawFactCard,
  babyTip,
  type BananaPose,
  type CharPose,
} from "./draw";

const W = ARENA_W;
const H = ARENA_H;
const MIN_X = 34;
const MAX_X = W - 34;
const MIN_Y = 156;
const MAX_Y = H - 26;

const P_SPEED = 240;
const DASH_SPEED = 720;
const DASH_T = 0.2;
const DASH_CD = 0.95;
const BANANA_HP = 720;
export const ESCAPE_TIME = 60;
const PLAYER_MAX_HP = 6;

const FACTS = [
  "Банан — это ягода!",
  "Авокадо — тоже ягода!",
  "Мёд не портится веками",
  "У осьминога три сердца",
  "Акулы старше деревьев",
  "Вомбаты какают кубиками",
  "Сердце креветки — в голове",
  "Венера крутится наоборот",
  "Бананы слегка радиоактивны",
];

const T_CHARGE = ["БАНАНОВАЯ АТАКА!", "Не убежишь!", "Я СПЕЛЫЙ И ЗЛОЙ!", "Банан-таран!"];
const T_THROW = ["Лови кожурки!", "Поскользнись!", "Подарочек!", "Кожурка-сюрприз!"];
const T_SPRAY = ["Бананчики, в бой!", "Банан-салют!", "Пиу-пиу-банан!"];
const T_JUMP = ["ПРЫГ-СКОК!", "Приземлюсь на тебя!", "Банан с неба!"];
const T_SLAP = ["Шлёп!", "Получай!", "Бац!"];
const T_HURT = ["Ай! Я же спелый!", "Моя кожура!", "Не по шкурке!", "Я не пюре!", "Пощади витамины!"];
const T_HITP = ["Ха! Бананас!", "Съела?", "Я БАНАН!", "Банан-бабах!"];
const T_SLIP = ["Кто разлил кожуру?!", "Ой-ёй-ёй!", "Скользко-о-о!"];
const T_ROAR = ["Теперь я СЕРЬЁЗНЫЙ банан!", "Ты разозлила банана!", "Я ЕЩЁ НЕ ОЧИЩЕН!"];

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

type BState =
  | "intro"
  | "chase"
  | "slap"
  | "charge_wind"
  | "charge"
  | "throw"
  | "spray"
  | "jump"
  | "dizzy"
  | "roar"
  | "dead";

interface Bubble {
  text: string;
  t: number;
  dur: number;
}

interface Banana {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  lagHp: number;
  maxHp: number;
  st: BState;
  stT: number;
  face: 1 | -1;
  phase: number;
  flash: number;
  hurtT: number;
  slowT: number;
  atkTimer: number;
  slapCd: number;
  lastAtk: string;
  cdx: number;
  cdy: number;
  dizzyDur: number;
  dizzyKind: "dizzy" | "slip";
  done: boolean;
  stage: number;
  spin: number;
  air: number;
  squash: number;
  bubble: Bubble | null;
  lastTalk: number;
}

interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  kvx: number;
  kvy: number;
  hp: number;
  maxHp: number;
  face: 1 | -1;
  aim: number;
  invul: number;
  dashT: number;
  dashCd: number;
  dashDx: number;
  dashDy: number;
  slipT: number;
  slowT: number;
  hugPhase: "none" | "leap" | "hug";
  hugKind: "b" | "a";
  hugT: number;
  hugTick: number;
  hugSide: 1 | -1;
  milkPhase: "none" | "out" | "pour" | "back";
  milkT: number;
  milkTick: number;
  milkFx: number;
  milkFy: number;
  babyX: number;
  babyY: number;
  spin: number;
  atkCd: number;
  meleeCd: number;
  meleeT: number;
  meleeAng: number;
  meleeHit: boolean;
  castT: number;
  wailT: number;
  special: number;
  specialReady: boolean;
  mv: number;
  dead: number;
  bubble: Bubble | null;
  fx: number;
}

interface Bolt {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  dmg: number;
  kind: "star" | "tear" | "poop" | "fact";
  g?: number;
  r: number;
  rot: number;
  trail: number;
}

export interface EShot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  rot: number;
  kind?: "banana" | "avo";
}

interface Peel {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  x: number;
  y: number;
  t: number;
  dur: number;
  z: number;
  landed: boolean;
  age: number;
  life: number;
  rot: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  grav: number;
  kind: "dot" | "star" | "chunk" | "heart";
  rot: number;
  vr: number;
}

export interface FText {
  acc?: number;
  x: number;
  y: number;
  text: string;
  t: number;
  dur: number;
  color: string;
  size: number;
}

interface Ring {
  x: number;
  y: number;
  maxR: number;
  t: number;
  dur: number;
  color: string;
  width: number;
  fill: boolean;
}

interface Slash {
  r?: number;
  x: number;
  y: number;
  ang: number;
  t: number;
  dur: number;
  color: string;
}

interface Pickup {
  x: number;
  y: number;
  t: number;
}

export interface GameOptions {
  mode: Mode;
  opponent: Opponent;
  skin: SkinId;
  touch: boolean;
  onEnd: (r: GameResult) => void;
  onPause: (p: boolean) => void;
  onSkin: (s: SkinId) => void;
}

export function bestKey(mode: Mode, opponent: Opponent = "banana") {
  return opponent === "banana" ? `wvb-best-${mode}` : `wvb-best-${mode}-${opponent}`;
}

export class Game {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bg: HTMLCanvasElement;
  private opts: GameOptions;
  private mode: Mode;
  private opp: Opponent;
  private bOn = true;
  private av: Avocado | null = null;
  private skin: SkinId;
  private raf = 0;
  private last = 0;
  private alive = true;
  private paused = false;
  private timeScale = 1;
  private slowT = 0;
  private rawDt = 0;
  private k = 1;

  private state: "intro" | "playing" | "won" | "lost" = "intro";
  private stateT = 0;
  private endT = 0;
  private ended = false;
  private elapsed = 0;
  private clock = 0;
  private shake = 0;
  private nextHeart = 12;
  private tearTimer = 0;
  private koFlash = 0;
  private dmgText: FText | null = null;

  private keys = new Set<string>();
  private mouse = { x: W / 2, y: H / 2, inside: false, lastMove: -100, left: false, right: false };
  private touch = { mx: 0, my: 0, shoot: false, melee: false };
  private pressDash = false;
  private pressSpecial = false;

  private p: Player;
  private b: Banana;
  private bolts: Bolt[] = [];
  private shots: EShot[] = [];
  private peels: Peel[] = [];
  private parts: Particle[] = [];
  private texts: FText[] = [];
  private rings: Ring[] = [];
  private slashes: Slash[] = [];
  private pickups: Pickup[] = [];
  private puddles: Array<{ x: number; y: number; r: number; t: number; dur: number }> = [];
  // Olga's "puzzled" stacks on each boss (3 facts in a row = brain freeze)
  private conf = {
    b: { n: 0, t: 0, lock: 0 },
    a: { n: 0, t: 0, lock: 0 },
  };

  private cp: CharPose = defaultChar();
  private bp: BananaPose = defaultBanana();

  private ro?: ResizeObserver;
  private handlers: Array<[EventTarget, string, EventListenerOrEventListenerObject, AddEventListenerOptions | undefined]> = [];

  constructor(canvas: HTMLCanvasElement, opts: GameOptions) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d")!;
    this.opts = opts;
    this.mode = opts.mode;
    this.opp = opts.opponent;
    this.bOn = this.opp !== "avocado";
    this.skin = opts.skin;
    this.bg = createBackground();
    const duo = this.opp === "duo";
    const bananaHp = duo ? 460 : BANANA_HP;
    const avoHp = duo ? 400 : 760;

    this.p = {
      x: 230,
      y: 430,
      vx: 0,
      vy: 0,
      kvx: 0,
      kvy: 0,
      hp: PLAYER_MAX_HP,
      maxHp: PLAYER_MAX_HP,
      face: 1,
      aim: 0,
      invul: 0,
      dashT: 0,
      dashCd: 0,
      dashDx: 1,
      dashDy: 0,
      slipT: 0,
      slowT: 0,
      hugPhase: "none",
      hugKind: "b",
      hugT: 0,
      hugTick: 0,
      hugSide: -1,
      milkPhase: "none",
      milkT: 0,
      milkTick: 0,
      milkFx: 0,
      milkFy: 0,
      babyX: 0,
      babyY: 0,
      spin: 0,
      atkCd: 0,
      meleeCd: 0,
      meleeT: -1,
      meleeAng: 0,
      meleeHit: false,
      castT: 0,
      wailT: 0,
      special: this.mode === "fight" ? 25 : 40,
      specialReady: false,
      mv: 0,
      dead: 0,
      bubble: null,
      fx: 0,
    };
    this.b = {
      x: duo ? 800 : 770,
      y: duo ? 330 : 390,
      vx: 0,
      vy: 0,
      hp: bananaHp,
      lagHp: bananaHp,
      maxHp: bananaHp,
      st: "intro",
      stT: 0,
      face: -1,
      phase: 1,
      flash: 0,
      hurtT: 0,
      slowT: 0,
      atkTimer: 1.5,
      slapCd: 1,
      lastAtk: "",
      cdx: -1,
      cdy: 0,
      dizzyDur: 1.5,
      dizzyKind: "dizzy",
      done: false,
      stage: 0,
      spin: 0,
      air: 0,
      squash: 0,
      bubble: null,
      lastTalk: -10,
    };
    if (this.bOn) {
      this.say(
        duo
          ? "Мы с другом — вдвоём на одного!"
          : this.mode === "fight"
            ? "Я — БАНАН! Бойся меня!"
            : "Попробуй убежать от БАНАНА!",
        2.3
      );
    }
    if (this.opp !== "banana") {
      const host: AvoHost = {
        mode: this.mode,
        duo,
        gameState: () => this.state,
        clock: () => this.clock,
        elapsed: () => this.elapsed,
        player: () => this.p,
        hurtPlayer: (n, kx, ky) => this.hurtPlayer(n, kx, ky),
        slowPlayer: (t) => {
          this.p.slowT = Math.max(this.p.slowT, t);
        },
        pushShot: (s) => {
          this.shots.push(s);
        },
        burst: (x, y, n, colors, speed, life, size, grav, kind) => this.burst(x, y, n, colors, speed, life, size, grav, kind),
        ring: (x, y, maxR, dur, color, width, fill) => this.ring(x, y, maxR, dur, color, width, fill),
        slash: (x, y, ang, color, r) => {
          this.slashes.push({ x, y, ang, t: 0, dur: 0.3, color, r });
        },
        addText: (x, y, text, color, size) => this.addText(x, y, text, color, size),
        shake: (n) => {
          this.shake = Math.max(this.shake, n);
        },
        addSpecial: (n) => {
          this.p.special = Math.min(100, this.p.special + n);
        },
        shoveFrom: (x, y, R, force) => {
          const dx = this.p.x - x;
          const dy = this.p.y - y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < R) {
            this.p.kvx += (dx / d) * force;
            this.p.kvy += (dy / d) * force;
          }
        },
        clearShots: () => {
          this.shots.length = 0;
        },
        onDown: () => this.onAvocadoDown(),
      };
      this.av = new Avocado(host, duo ? 720 : 770, duo ? 480 : 390, avoHp);
    }

    this.bindInput();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.resize();
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  /* ------------------------------ public API ------------------------------ */

  destroy() {
    this.alive = false;
    cancelAnimationFrame(this.raf);
    this.ro?.disconnect();
    for (const [t, n, h, o] of this.handlers) t.removeEventListener(n, h, o);
    this.handlers = [];
  }

  setSkin(s: SkinId) {
    if (s === this.skin || this.p.hugPhase !== "none" || this.p.milkPhase !== "none") return;
    this.skin = s;
    sfx.skin();
    this.burst(this.p.x, this.p.y - 30, 24, ["#fff", "#ffe135", "#ff9ad5", "#9ad7ff"], 220, 0.7, 5, 0, "star");
    this.ring(this.p.x, this.p.y - 20, 70, 0.4, "#fff", 4);
    this.opts.onSkin(s);
    this.p.bubble = {
      text:
        s === "witch"
          ? "Ведьма снова в деле!"
          : s === "dog"
            ? "Гав! Хани на связи!"
            : s === "olga"
              ? "Ольга всё проверила. Начинаем!"
              : "Шмыг-шмыг... я готова!",
      t: 0,
      dur: 1.6,
    };
  }

  getSkin() {
    return this.skin;
  }

  setPaused(v: boolean) {
    if (this.ended || this.state === "won" || this.state === "lost") return;
    if (v === this.paused) return;
    this.paused = v;
    this.keys.clear();
    this.mouse.left = false;
    this.mouse.right = false;
    this.opts.onPause(v);
  }

  togglePause() {
    this.setPaused(!this.paused);
  }

  toggleMute() {
    setMuted(!isMuted());
    return isMuted();
  }

  setTouchMove(x: number, y: number) {
    this.touch.mx = x;
    this.touch.my = y;
  }
  setTouchShoot(v: boolean) {
    this.touch.shoot = v;
  }
  setTouchMelee(v: boolean) {
    this.touch.melee = v;
  }
  touchDash() {
    this.pressDash = true;
  }
  touchSpecial() {
    this.pressSpecial = true;
  }

  /* -------------------------------- input -------------------------------- */

  private on(t: EventTarget, n: string, h: (e: never) => void, o?: AddEventListenerOptions) {
    t.addEventListener(n, h as EventListener, o);
    this.handlers.push([t, n, h as EventListener, o]);
  }

  private bindInput() {
    const prevent = new Set(["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight"]);
    this.on(window, "keydown", (e: KeyboardEvent) => {
      if (prevent.has(e.code)) e.preventDefault();
      if (e.repeat) return;
      initAudio();
      this.keys.add(e.code);
      if (e.code === "Escape" || e.code === "KeyP") this.togglePause();
      if (this.paused) return;
      if (e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "KeyL") this.pressDash = true;
      if (e.code === "KeyE" || e.code === "KeyQ") this.pressSpecial = true;
      if (e.code === "KeyC") this.setSkin(nextSkin(this.skin));
      if (e.code === "KeyM") this.toggleMute();
    });
    this.on(window, "keyup", (e: KeyboardEvent) => {
      if (prevent.has(e.code)) e.preventDefault();
      this.keys.delete(e.code);
    });
    this.on(window, "blur", () => {
      this.keys.clear();
      this.mouse.left = false;
      this.mouse.right = false;
      if (this.state === "playing" || this.state === "intro") this.setPaused(true);
    });
    this.on(document, "visibilitychange", () => {
      if (document.hidden && (this.state === "playing" || this.state === "intro")) this.setPaused(true);
    });

    const pos = (e: PointerEvent) => {
      const r = this.canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * W;
      this.mouse.y = ((e.clientY - r.top) / r.height) * H;
    };
    this.on(this.canvas, "pointermove", (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pos(e);
      this.mouse.inside = true;
      this.mouse.lastMove = this.clock;
    });
    this.on(this.canvas, "pointerleave", () => {
      this.mouse.inside = false;
    });
    this.on(this.canvas, "pointerdown", (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      initAudio();
      pos(e);
      this.mouse.inside = true;
      this.mouse.lastMove = this.clock;
      if (e.button === 0) this.mouse.left = true;
      if (e.button === 2) this.mouse.right = true;
    });
    this.on(window, "pointerup", (e: PointerEvent) => {
      if (e.button === 0) this.mouse.left = false;
      if (e.button === 2) this.mouse.right = false;
    });
    this.on(this.canvas, "contextmenu", (e: Event) => e.preventDefault());
  }

  private resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cw = this.canvas.clientWidth;
    if (!cw) return;
    const w = Math.round(cw * dpr);
    if (this.canvas.width !== w) {
      this.canvas.width = w;
      this.canvas.height = Math.round((w * H) / W);
    }
    this.k = this.canvas.width / W;
  }

  /* ------------------------------- main loop ------------------------------- */

  private frame = (now: number) => {
    if (!this.alive) return;
    const raw = Math.max(0, Math.min(0.033, (now - this.last) / 1000));
    this.last = now;
    this.rawDt = raw;
    if (!this.paused) {
      if (this.slowT > 0) {
        this.slowT -= raw;
        if (this.slowT <= 0) this.timeScale = 1;
      }
      this.update(raw * this.timeScale);
    }
    this.render();
    this.raf = requestAnimationFrame(this.frame);
  };

  private update(dt: number) {
    this.clock += dt;
    this.stateT += dt;
    const p = this.p;
    const b = this.b;

    if (this.state === "intro" && this.stateT >= 2.5) {
      this.state = "playing";
      this.stateT = 0;
      sfx.start();
    }
    if (this.state === "playing") {
      this.elapsed += dt;
      if (this.mode === "escape") {
        const np = this.elapsed < 20 ? 1 : this.elapsed < 40 ? 2 : 3;
        if (this.bOn && np > b.phase && b.st === "chase") {
          b.phase = np;
          this.enterRoar();
        }
        if (this.elapsed >= ESCAPE_TIME) this.escapeWin();
      }
      this.nextHeart -= dt;
      if (this.nextHeart <= 0) {
        this.nextHeart = this.opp === "duo" ? rnd(8, 12) : rnd(12, 18);
        if (this.pickups.length === 0 && p.hp < p.maxHp) {
          this.pickups.push({ x: rnd(120, W - 120), y: rnd(MIN_Y + 40, MAX_Y - 40), t: 0 });
        }
      }
    }
    if (this.state === "won" || this.state === "lost") {
      this.endT += this.rawDt;
      if (this.endT > (this.state === "won" ? 2.6 : 2.2)) this.finish();
    }

    for (const c of [this.conf.b, this.conf.a]) {
      c.lock = Math.max(0, c.lock - dt);
      if (c.n > 0) {
        c.t -= dt;
        if (c.t <= 0) c.n = 0;
      }
    }

    this.updatePlayer(dt);
    this.updateBanana(dt);
    this.av?.update(dt);
    this.updateBolts(dt);
    this.updateShots(dt);
    this.updatePeels(dt);
    this.updatePickups(dt);
    this.updateFx(dt);

    this.shake = Math.max(0, this.shake - dt * 40);
    this.koFlash = Math.max(0, this.koFlash - dt);
    b.lagHp += (b.hp - b.lagHp) * Math.min(1, dt * 3);
    if (b.lagHp < b.hp) b.lagHp = b.hp;
    if (p.bubble) {
      p.bubble.t += dt;
      if (p.bubble.t > p.bubble.dur) p.bubble = null;
    }
    if (b.bubble) {
      b.bubble.t += dt;
      if (b.bubble.t > b.bubble.dur) b.bubble = null;
    }
  }

  /* -------------------------------- player -------------------------------- */

  private bananaCenter() {
    return { x: this.b.x, y: this.b.y - 40 };
  }

  /** ground position of the closest living boss */
  private nearestBoss(): { x: number; y: number } | null {
    const p = this.p;
    let best: { x: number; y: number } | null = null;
    let bd = Infinity;
    if (this.bOn && this.b.st !== "dead") {
      bd = Math.hypot(this.b.x - p.x, this.b.y - p.y);
      best = { x: this.b.x, y: this.b.y };
    }
    if (this.av && this.av.st !== "dead") {
      const d = Math.hypot(this.av.x - p.x, this.av.y - p.y);
      if (d < bd) best = { x: this.av.x, y: this.av.y };
    }
    return best;
  }

  private allDown() {
    return (!this.bOn || this.b.st === "dead") && (!this.av || this.av.st === "dead");
  }

  private winFight() {
    if (this.state !== "playing") return;
    this.state = "won";
    this.stateT = 0;
    this.endT = 0;
    this.timeScale = 0.35;
    this.slowT = 1.3;
    this.shake = 22;
    this.koFlash = 0.3;
    this.shots.length = 0;
    sfx.win();
  }

  private onAvocadoDown() {
    if (this.allDown()) this.winFight();
    else {
      this.shake = Math.max(this.shake, 18);
      this.koFlash = 0.15;
    }
  }

  private updatePlayer(dt: number) {
    const p = this.p;
    const b = this.b;
    const k = this.keys;
    const controllable = this.state !== "won" && this.state !== "lost" && p.hugPhase === "none";

    p.atkCd = Math.max(0, p.atkCd - dt);
    p.meleeCd = Math.max(0, p.meleeCd - dt);
    p.dashCd = Math.max(0, p.dashCd - dt);
    p.invul = Math.max(0, p.invul - dt);
    p.slowT = Math.max(0, p.slowT - dt);
    if (p.slowT > 0 && Math.random() < dt * 14) {
      this.burst(p.x + rnd(-14, 14), p.y - rnd(0, 26), 1, ["#a3bf58", "#d9eb92"], 40, 0.5, 4, 300, "dot");
    }
    p.castT = Math.max(0, p.castT - dt);
    p.wailT = Math.max(0, p.wailT - dt);
    p.kvx *= Math.max(0, 1 - dt * 7);
    p.kvy *= Math.max(0, 1 - dt * 7);

    // aim
    const useMouse = !this.opts.touch && this.mouse.inside && this.clock - this.mouse.lastMove < 6;
    const tgt = this.nearestBoss();
    if (tgt) {
      if (useMouse) p.aim = Math.atan2(this.mouse.y + 30 - p.y, this.mouse.x - p.x);
      else p.aim = Math.atan2(tgt.y - 40 - p.y, tgt.x - p.x);
    }
    const cs = Math.cos(p.aim);
    if (cs > 0.12) p.face = 1;
    else if (cs < -0.12) p.face = -1;

    if (p.dead > 0) {
      p.dead = Math.min(1, p.dead + dt * 3);
      p.vx = p.vy = 0;
    }

    // input vector
    let mx = 0;
    let my = 0;
    if (controllable && p.dead === 0) {
      if (k.has("KeyA") || k.has("ArrowLeft")) mx -= 1;
      if (k.has("KeyD") || k.has("ArrowRight")) mx += 1;
      if (k.has("KeyW") || k.has("ArrowUp")) my -= 1;
      if (k.has("KeyS") || k.has("ArrowDown")) my += 1;
      mx += this.touch.mx;
      my += this.touch.my;
      const l = Math.hypot(mx, my);
      if (l > 1) {
        mx /= l;
        my /= l;
      }
    }

    // dash
    if (this.pressDash) {
      this.pressDash = false;
      if (controllable && p.dead === 0 && p.dashCd <= 0 && p.slipT <= 0 && this.state !== "intro") {
        let dx = mx;
        let dy = my;
        if (Math.hypot(dx, dy) < 0.1) {
          const nb = this.nearestBoss() ?? { x: b.x, y: b.y };
          dx = p.x - nb.x;
          dy = p.y - nb.y;
          const l = Math.hypot(dx, dy) || 1;
          dx /= l;
          dy /= l;
        } else {
          const l = Math.hypot(dx, dy);
          dx /= l;
          dy /= l;
        }
        p.dashDx = dx;
        p.dashDy = dy;
        p.dashT = DASH_T;
        p.dashCd = DASH_CD;
        sfx.dash();
        this.burst(p.x, p.y - 4, 10, ["#fff", "#cfe9ff"], 120, 0.4, 4, 0, "dot");
      }
    }
    if (this.pressSpecial) {
      this.pressSpecial = false;
      if (controllable && this.state === "playing" && p.dead === 0 && p.special >= 100 && p.slipT <= 0) this.castSpecial();
    }

    this.updateHug(dt);
    this.updateMilk(dt);

    if (p.dashT > 0) {
      p.dashT -= dt;
      p.vx = p.dashDx * DASH_SPEED;
      p.vy = p.dashDy * DASH_SPEED;
      if (Math.random() < 0.7) this.burst(p.x, p.y - 20, 1, ["rgba(255,255,255,.7)"], 20, 0.35, 9, 0, "dot");
    } else if (p.slipT > 0) {
      p.slipT -= dt;
      p.vx *= Math.max(0, 1 - dt * 1.1);
      p.vy *= Math.max(0, 1 - dt * 1.1);
      p.spin += dt * 15;
      if (p.slipT <= 0) p.spin = 0;
    } else if (p.dead === 0) {
      const sm = p.slowT > 0 ? 0.55 : 1;
      const tx = mx * P_SPEED * sm;
      const ty = my * P_SPEED * sm;
      const f = Math.min(1, dt * 14);
      p.vx += (tx - p.vx) * f;
      p.vy += (ty - p.vy) * f;
    }

    p.x += (p.vx + p.kvx) * dt;
    p.y += (p.vy + p.kvy) * dt;
    p.x = clamp(p.x, MIN_X, MAX_X);
    p.y = clamp(p.y, MIN_Y, MAX_Y);

    // solid avocado
    if (this.av && this.av.st !== "dead" && this.av.air < 40) {
      const a = this.av;
      const dx = p.x - a.x;
      const dy = p.y - a.y;
      const d = Math.hypot(dx, dy);
      const minD = 46;
      if (d < minD && d > 0.001) {
        p.x = clamp(a.x + (dx / d) * minD, MIN_X, MAX_X);
        p.y = clamp(a.y + (dy / d) * minD, MIN_Y, MAX_Y);
      }
    }
    // solid banana (can't walk through)
    if (this.bOn && b.st !== "dead" && b.air < 40) {
      const dx = p.x - b.x;
      const dy = p.y - b.y;
      const d = Math.hypot(dx, dy);
      const minD = 40;
      if (d < minD && d > 0.001) {
        p.x = b.x + (dx / d) * minD;
        p.y = b.y + (dy / d) * minD;
        p.x = clamp(p.x, MIN_X, MAX_X);
        p.y = clamp(p.y, MIN_Y, MAX_Y);
      }
    }

    const speed = Math.hypot(p.vx, p.vy);
    p.mv += (clamp(speed / P_SPEED, 0, 1) - p.mv) * Math.min(1, dt * 10);

    // special charge (passive)
    if (this.state === "playing" && p.special < 100) {
      p.special = Math.min(100, p.special + dt * 1.6);
    }
    if (p.special >= 100 && !p.specialReady) {
      p.specialReady = true;
      sfx.ready();
      this.addText(p.x, p.y - 100, "СПЕЦ ГОТОВ!", "#ffe135", 18);
    }
    if (p.special < 100) p.specialReady = false;

    // attacks
    if (controllable && this.state === "playing" && p.dead === 0 && p.slipT <= 0 && p.dashT <= 0) {
      const shoot = k.has("Space") || k.has("KeyJ") || this.mouse.left || this.touch.shoot;
      const melee = k.has("KeyF") || k.has("KeyK") || this.mouse.right || this.touch.melee;
      if (melee && p.meleeCd <= 0 && p.meleeT < 0) this.startMelee();
      else if (shoot && p.atkCd <= 0 && p.meleeT < 0) this.fireBolt();
    }
    if (p.meleeT >= 0) {
      p.meleeT += dt / 0.26;
      if (!p.meleeHit && p.meleeT > 0.4) {
        p.meleeHit = true;
        this.doMeleeHit();
      }
      if (p.meleeT >= 1) p.meleeT = -1;
    }

    // cosmetic particles
    this.tearTimer -= dt;
    if (this.tearTimer <= 0 && p.dead === 0) {
      this.tearTimer = 0.11;
      if (this.skin === "girl") {
        const s = Math.random() < 0.5 ? -1 : 1;
        this.parts.push({
          x: p.x + s * 5 * p.face * 0.85 + 2 * p.face,
          y: p.y - 43,
          vx: s * rnd(25, 80) + p.vx * 0.2,
          vy: rnd(-90, -30),
          life: 0.65,
          max: 0.65,
          size: rnd(2.2, 3.6),
          color: "#8fd6ff",
          grav: 650,
          kind: "dot",
          rot: 0,
          vr: 0,
        });
      } else if (this.skin === "witch" && Math.random() < 0.45) {
        this.parts.push({
          x: p.x + rnd(-16, 16),
          y: p.y - rnd(40, 90),
          vx: rnd(-10, 10),
          vy: rnd(-30, -8),
          life: 0.7,
          max: 0.7,
          size: rnd(2, 4),
          color: pick(["#ffe97a", "#d6a8ff", "#fff"]),
          grav: 0,
          kind: "star",
          rot: 0,
          vr: rnd(-4, 4),
        });
      }
    }
  }

  private fireBolt() {
    const p = this.p;
    const a = p.aim;
    const ox = p.x + Math.cos(a) * 22;
    const oy = p.y + Math.sin(a) * 14;
    if (this.skin === "witch") {
      this.bolts.push({
        x: ox,
        y: oy,
        vx: Math.cos(a) * 650,
        vy: Math.sin(a) * 650,
        life: 1.1,
        dmg: 10,
        kind: "star",
        r: 11,
        rot: 0,
        trail: 0,
      });
      p.atkCd = 0.3;
      sfx.shootWitch();
    } else if (this.skin === "olga") {
      this.bolts.push({
        x: ox,
        y: oy,
        vx: Math.cos(a) * 610,
        vy: Math.sin(a) * 610,
        life: 1.2,
        dmg: 7,
        kind: "fact",
        g: Math.floor(Math.random() * 3),
        r: 11,
        rot: 0,
        trail: 0,
      });
      p.atkCd = 0.32;
      sfx.factShoot();
    } else if (this.skin === "dog") {
      this.bolts.push({
        x: ox,
        y: oy,
        vx: Math.cos(a) * 540,
        vy: Math.sin(a) * 540,
        life: 1.2,
        dmg: 12,
        kind: "poop",
        r: 12,
        rot: 0,
        trail: 0,
      });
      p.atkCd = 0.4;
      sfx.shootDog();
    } else {
      for (const off of [-0.08, 0.08]) {
        this.bolts.push({
          x: ox,
          y: oy,
          vx: Math.cos(a + off) * 560,
          vy: Math.sin(a + off) * 560,
          life: 1.1,
          dmg: 5.5,
          kind: "tear",
          r: 9,
          rot: 0,
          trail: 0,
        });
      }
      p.atkCd = 0.33;
      sfx.shootGirl();
    }
    p.castT = 0.2;
  }

  private startMelee() {
    const p = this.p;
    p.meleeT = 0;
    p.meleeAng = p.aim;
    p.meleeHit = false;
    p.meleeCd = 0.62;
    sfx.swing();
    this.slashes.push({
      x: p.x,
      y: p.y - 30,
      ang: p.aim,
      t: 0,
      dur: 0.3,
      color: this.skin === "witch" ? "#d6a8ff" : this.skin === "dog" ? "#ffd9a8" : this.skin === "olga" ? "#b9d4ff" : "#ffb3d1",
    });
  }

  private doMeleeHit() {
    const p = this.p;
    const b = this.b;
    // deflect shots
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      const d = Math.hypot(s.x - p.x, s.y - p.y);
      if (d < 100 && Math.abs(angDiff(Math.atan2(s.y - p.y, s.x - p.x), p.meleeAng)) < 1.4) {
        this.burst(s.x, s.y - 30, 8, ["#ffe135", "#fff"], 160, 0.4, 4, 200, "chunk");
        this.shots.splice(i, 1);
      }
    }
    this.meleeAvocado();
    const dx = b.x - p.x;
    const dy = b.y - p.y;
    const d = Math.hypot(dx, dy);
    if (!this.bOn || b.st === "dead") return;
    if (d < 112 && Math.abs(angDiff(Math.atan2(dy, dx), p.meleeAng)) < 1.4) {
      const dmg = this.skin === "witch" || this.skin === "olga" ? 26 : this.skin === "dog" ? 24 : 22;
      const kb = this.skin === "witch" ? 440 : this.skin === "dog" ? 500 : this.skin === "olga" ? 460 : 560;
      const l = d || 1;
      const hit = this.damageBanana(dmg, { kx: (dx / l) * kb, ky: (dy / l) * kb, gain: 11 });
      if (hit) {
        this.shake = Math.max(this.shake, 9);
        sfx.hitBanana();
        this.burst(b.x, b.y - 60, 16, ["#ffe135", "#fff6a0", "#f2bd0f"], 260, 0.6, 5, 500, "chunk");
        if (this.skin === "girl") this.burst(b.x, b.y - 60, 8, ["#8fd6ff"], 220, 0.6, 4, 400, "dot");
      }
    }
  }

  /* ------------- Khani's super: leap, hug & lick the enemy ------------- */

  private nearestBossRef(): { kind: "b" | "a"; x: number; y: number } | null {
    const p = this.p;
    let best: { kind: "b" | "a"; x: number; y: number } | null = null;
    let bd = Infinity;
    if (this.bOn && this.b.st !== "dead") {
      bd = Math.hypot(this.b.x - p.x, this.b.y - p.y);
      best = { kind: "b", x: this.b.x, y: this.b.y };
    }
    if (this.av && this.av.st !== "dead") {
      const d = Math.hypot(this.av.x - p.x, this.av.y - p.y);
      if (d < bd) best = { kind: "a", x: this.av.x, y: this.av.y };
    }
    return best;
  }

  private hugTarget(): { x: number; y: number } | null {
    if (this.p.hugKind === "b") return this.bOn && this.b.st !== "dead" ? { x: this.b.x, y: this.b.y } : null;
    return this.av && this.av.st !== "dead" ? { x: this.av.x, y: this.av.y } : null;
  }

  private startHug() {
    const p = this.p;
    const t = this.nearestBossRef();
    if (!t) return;
    p.special = 0;
    p.specialReady = false;
    p.hugKind = t.kind;
    p.hugPhase = "leap";
    p.hugT = 0;
    p.hugSide = p.x < t.x ? -1 : 1;
    p.dashT = 0;
    p.meleeT = -1;
    p.invul = Math.max(p.invul, 0.9);
    p.bubble = { text: "Обнимашки!", t: 0, dur: 1.4 };
    sfx.bark();
    this.shake = Math.max(this.shake, 6);
  }

  /** soft damage tick (+ optional stun) on the hugged boss; false if it can't be hugged right now */
  private hugHit(dmg: number, stun: number): boolean {
    const o = { soft: true, gain: 0, stun, silent: false };
    if (this.p.hugKind === "b") return this.damageBanana(dmg, o);
    return this.av ? this.av.damage(dmg, o) : false;
  }

  private endHug(success: boolean) {
    const p = this.p;
    if (p.hugPhase === "none") return;
    const tgt = this.hugTarget();
    p.hugPhase = "none";
    p.invul = Math.max(p.invul, 0.5);
    if (!success) return;
    if (tgt) {
      this.ring(tgt.x, tgt.y - 40, 130, 0.5, "#ff9ab0", 10, true);
      this.burst(tgt.x, tgt.y - 70, 22, ["#ff8aa3", "#ffb3c6", "#fff"], 300, 0.9, 7, -60, "heart");
    }
    if (p.hp < p.maxHp) {
      p.hp++;
      this.addText(p.x, p.y - 100, "+1", "#7dff9a", 24);
      sfx.heal();
    }
    p.bubble = { text: "Гав! Люблю тебя!", t: 0, dur: 1.4 };
  }

  private updateHug(dt: number) {
    const p = this.p;
    if (p.hugPhase === "none") return;
    const tgt = this.hugTarget();
    if (!tgt || this.state !== "playing" || p.dead > 0) {
      this.endHug(false);
      return;
    }
    p.face = tgt.x >= p.x ? 1 : -1;
    p.vx = p.vy = 0;
    p.kvx = p.kvy = 0;
    p.invul = Math.max(p.invul, p.hugPhase === "leap" ? 0.3 : 0);
    const gx = clamp(tgt.x + p.hugSide * 58, MIN_X, MAX_X);
    const gy = clamp(tgt.y + 4, MIN_Y, MAX_Y);
    if (p.hugPhase === "leap") {
      p.hugT += dt;
      const dx = gx - p.x;
      const dy = gy - p.y;
      const d = Math.hypot(dx, dy);
      const step = 1250 * dt;
      if (Math.random() < 0.8) this.burst(p.x, p.y - 10, 1, ["#fff", "#ffd9a8"], 30, 0.35, 9, 0, "dot");
      if (d <= step + 4) {
        p.x = gx;
        p.y = gy;
        // landed on the target: try to hug
        if (this.hugHit(8, 2.6)) {
          p.hugPhase = "hug";
          p.hugT = 2.4;
          p.hugTick = 0.3;
          this.shake = Math.max(this.shake, 10);
          sfx.bark();
          this.burst(tgt.x, tgt.y - 70, 14, ["#ff8aa3", "#ffb3c6", "#fff"], 260, 0.8, 7, -60, "heart");
        } else {
          p.hugPhase = "none";
          p.special = 60;
          this.addText(p.x, p.y - 100, "Мимо!", "#fff", 22);
        }
      } else {
        p.x += (dx / d) * step;
        p.y += (dy / d) * step;
        if (p.hugT > 0.9) this.endHug(false);
      }
      return;
    }
    // hugging: stay glued to the boss and keep licking
    p.x += (gx - p.x) * Math.min(1, dt * 12);
    p.y += (gy - p.y) * Math.min(1, dt * 12);
    p.hugT -= dt;
    p.hugTick -= dt;
    if (p.hugTick <= 0) {
      p.hugTick = 0.3;
      if (!this.hugHit(8, 0)) {
        this.endHug(true);
        return;
      }
      sfx.lick();
      this.burst(tgt.x + rnd(-20, 20), tgt.y - rnd(40, 110), 3, ["#ff8aa3", "#ffb3c6"], 90, 1.0, 6, -80, "heart");
      this.burst(tgt.x + rnd(-24, 24), tgt.y - rnd(30, 100), 5, ["#cfeeff", "#fff"], 120, 0.5, 4, 300, "dot");
      if (Math.random() < 0.5) this.addText(tgt.x + rnd(-30, 30), tgt.y - 120, pick(["лиз!", "чмок!", "слюни!", "мур!"]), "#ffb3c6", 18);
    }
    if (p.hugT <= 0) this.endHug(true);
  }

  /* ------- Olga's super: baby Sofia pours milk over the enemy ------- */

  private babyHome() {
    const p = this.p;
    return { x: clamp(p.x - p.face * 38, MIN_X, MAX_X), y: clamp(p.y + 6, MIN_Y, MAX_Y) };
  }

  private babyPack() {
    const p = this.p;
    return { x: p.x - p.face * 12, y: p.y - 46 };
  }

  private startMilk() {
    const p = this.p;
    if (!this.nearestBossRef()) return;
    p.special = 0;
    p.specialReady = false;
    p.milkPhase = "out";
    p.milkT = 0;
    p.milkTick = 0.2;
    const pk = this.babyPack();
    p.milkFx = pk.x;
    p.milkFy = pk.y;
    p.babyX = pk.x;
    p.babyY = pk.y;
    p.castT = 0.6;
    p.bubble = { text: "Софья, твой выход!", t: 0, dur: 1.5 };
    sfx.pop();
    this.burst(pk.x, pk.y - 10, 14, ["#fff", "#ffe27a", "#ff9ab0"], 200, 0.5, 5, 0, "star");
  }

  private updateMilk(dt: number) {
    const p = this.p;
    if (p.milkPhase === "none") return;
    if (this.state !== "playing" || p.dead > 0) {
      p.milkPhase = "none";
      return;
    }
    p.milkT += dt;
    const home = this.babyHome();
    if (p.milkPhase === "out") {
      const u = clamp(p.milkT / 0.4, 0, 1);
      const e = easeOut(u);
      p.babyX = p.milkFx + (home.x - p.milkFx) * e;
      p.babyY = p.milkFy + (home.y - p.milkFy) * e;
      if (u >= 1) {
        p.milkPhase = "pour";
        p.milkT = 0;
        p.milkTick = 0.15;
        sfx.giggle();
        this.ring(home.x, home.y - 10, 50, 0.35, "#fff", 4);
      }
    } else if (p.milkPhase === "pour") {
      const f = Math.min(1, dt * 8);
      p.babyX += (home.x - p.babyX) * f;
      p.babyY += (home.y - p.babyY) * f;
      p.milkTick -= dt;
      if (p.milkTick <= 0) {
        p.milkTick = 0.2;
        this.milkTickHit();
      }
      if (p.milkT >= 2.4) {
        p.milkPhase = "back";
        p.milkT = 0;
        p.milkFx = p.babyX;
        p.milkFy = p.babyY;
      }
    } else {
      const u = clamp(p.milkT / 0.35, 0, 1);
      const pk = this.babyPack();
      const e = u * u;
      p.babyX = p.milkFx + (pk.x - p.milkFx) * e;
      p.babyY = p.milkFy + (pk.y - p.milkFy) * e;
      if (u >= 1) {
        p.milkPhase = "none";
        this.burst(pk.x, pk.y - 10, 10, ["#fff", "#ffe27a"], 160, 0.4, 4, 0, "star");
        p.bubble = { text: "Спасибо, Софья!", t: 0, dur: 1.3 };
      }
    }
  }

  private babyGeom() {
    const p = this.p;
    const t = this.nearestBossRef();
    const face: 1 | -1 = t ? (t.x >= p.babyX ? 1 : -1) : p.face;
    let aim = face === 1 ? -0.7 : Math.PI + 0.7;
    let dist = 0;
    if (t) {
      const ax = p.babyX + face * 10 * 0.95;
      const ay = p.babyY - 22 * 0.95;
      aim = Math.atan2(t.y - 70 - ay, t.x - ax) + (face === 1 ? -0.55 : 0.55);
      dist = Math.hypot(t.x - p.babyX, t.y - p.babyY);
    }
    return { t, face, aim, dist, tip: babyTip(p.babyX, p.babyY, face, aim, 0.95) };
  }

  private milkTickHit() {
    const g = this.babyGeom();
    if (!g.t || g.dist > 560) return;
    const o = { soft: true, gain: 0 };
    const ok = g.t.kind === "b" ? this.damageBanana(5, o) : this.av ? this.av.damage(5, o) : false;
    sfx.splash();
    this.burst(g.t.x + rnd(-14, 14), g.t.y - rnd(40, 100), 5, ["#fff", "#eaf4ff", "#cfe6ff"], 160, 0.6, 5, 420, "dot");
    this.puddles.push({ x: g.t.x + rnd(-24, 24), y: g.t.y + rnd(-6, 10), r: rnd(26, 40), t: 0, dur: 3.6 });
    if (!ok) return;
    if (g.t.kind === "b") this.b.slowT = Math.max(this.b.slowT, 2.0);
    else if (this.av) this.av.slowT = Math.max(this.av.slowT, 2.0);
  }

  /** Olga's interesting fact landed: slow the boss; 3 in a row = brain freeze (stun) */
  private factHit(x: number, y: number, hit: boolean, who: "b" | "a") {
    sfx.factHit();
    this.burst(x, y - 30, 8, ["#9fc2ff", "#fff", "#ffe97a"], 180, 0.5, 4, 0, "star");
    if (!hit) return;
    if (who === "b") this.b.slowT = Math.max(this.b.slowT, 1.0);
    else if (this.av) this.av.slowT = Math.max(this.av.slowT, 1.0);
    const c = this.conf[who];
    if (c.lock > 0) return;
    const pos = who === "b" ? { x: this.b.x, y: this.b.y } : this.av ? { x: this.av.x, y: this.av.y } : { x, y };
    c.n++;
    c.t = 3.2;
    if (c.n === 1) this.addText(pos.x, pos.y - 150, pick(FACTS), "#cfe0ff", 15);
    if (c.n >= 3) {
      c.n = 0;
      c.lock = 4.5;
      const o = { stun: 1.5, soft: true, silent: true, gain: 3 };
      if (who === "b") this.damageBanana(0, o);
      else this.av?.damage(0, o);
      this.addText(pos.x, pos.y - 172, "ОЗАДАЧЕН!", "#ffd23f", 24);
      sfx.crit();
      this.burst(pos.x, pos.y - 110, 14, ["#ffe97a", "#fff", "#9fc2ff"], 240, 0.8, 6, 0, "star");
    }
  }

  private poopSplat(x: number, y: number, hit: boolean, who: "b" | "a") {
    sfx.poopHit();
    this.burst(x, y - 30, 9, ["#8b5a2b", "#6b4020", "#a5c46a"], 220, 0.6, 5, 500, "chunk");
    if (!hit) return;
    if (who === "b") this.b.slowT = Math.max(this.b.slowT, 1.1);
    else if (this.av) this.av.slowT = Math.max(this.av.slowT, 1.1);
    this.burst(x, y - 40, 6, ["#a5c46a", "#8bb04a"], 40, 0.9, 7, -50, "dot");
    if (Math.random() < 0.35) this.addText(x, y - 90, pick(["ФУ!", "Вонища!", "Фу-у!"]), "#a5c46a", 18);
  }

  private meleeAvocado() {
    const a = this.av;
    if (!a || a.st === "dead") return;
    const p = this.p;
    const dx = a.x - p.x;
    const dy = a.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 120 && Math.abs(angDiff(Math.atan2(dy, dx), p.meleeAng)) < 1.4) {
      const dmg = this.skin === "witch" || this.skin === "olga" ? 26 : this.skin === "dog" ? 24 : 22;
      const kb = this.skin === "witch" ? 380 : this.skin === "dog" ? 430 : this.skin === "olga" ? 400 : 480;
      const l = d || 1;
      const hit = a.damage(dmg, { kx: (dx / l) * kb, ky: (dy / l) * kb, gain: 11 });
      if (hit) {
        this.shake = Math.max(this.shake, 9);
        sfx.hitBanana();
        this.burst(a.x, a.y - 60, 16, ["#a3bf58", "#d9eb92", "#6f8a34"], 260, 0.6, 5, 500, "chunk");
        if (this.skin === "girl") this.burst(a.x, a.y - 60, 8, ["#8fd6ff"], 220, 0.6, 4, 400, "dot");
      }
    }
  }

  private specialAvocado(R: number, isWitch: boolean) {
    const a = this.av;
    if (!a || a.st === "dead") return;
    const p = this.p;
    const dx = a.x - p.x;
    const dy = a.y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < R + 30) {
      const kb = isWitch ? 260 : 800;
      const hit = a.damage(isWitch ? 55 : 36, {
        kx: (dx / d) * kb,
        ky: (dy / d) * kb,
        stun: isWitch ? 1.7 : 2.1,
        gain: 0,
      });
      if (hit) {
        this.burst(a.x, a.y - 60, 30, ["#a3bf58", "#d9eb92"], 380, 0.8, 6, 400, "chunk");
        sfx.crit();
      }
    }
  }

  private castSpecial() {
    if (this.skin === "dog") {
      this.startHug();
      return;
    }
    if (this.skin === "olga") {
      this.startMilk();
      return;
    }
    const p = this.p;
    const b = this.b;
    p.special = 0;
    p.specialReady = false;
    p.castT = 0.6;
    const isWitch = this.skin === "witch";
    const R = isWitch ? 300 : 340;
    this.shake = 14;
    this.koFlash = 0.18;
    if (isWitch) {
      sfx.special();
      p.bubble = { text: "Абракадабра!", t: 0, dur: 1.5 };
      this.ring(p.x, p.y - 20, R, 0.55, "#c58bff", 14, true);
      this.ring(p.x, p.y - 20, R * 0.7, 0.45, "#fff", 6);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU;
        this.bolts.push({
          x: p.x,
          y: p.y,
          vx: Math.cos(a) * 430,
          vy: Math.sin(a) * 430,
          life: 0.9,
          dmg: 5,
          kind: "star",
          r: 9,
          rot: 0,
          trail: 0,
        });
      }
      this.burst(p.x, p.y - 40, 40, ["#d6a8ff", "#ffe97a", "#fff", "#ff9ad5"], 380, 0.9, 6, 0, "star");
    } else {
      sfx.wail();
      p.wailT = 1.1;
      p.bubble = { text: "УААААААА!!!", t: 0, dur: 1.5 };
      this.ring(p.x, p.y - 20, R, 0.6, "#7fd0ff", 16, true);
      this.ring(p.x, p.y - 20, R * 0.6, 0.45, "#fff", 6);
      this.burst(p.x, p.y - 44, 60, ["#8fd6ff", "#bfe9ff", "#fff"], 460, 0.9, 5, 500, "dot");
    }
    // clear enemy projectiles
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      if (Math.hypot(s.x - p.x, s.y - p.y) < R) {
        this.burst(s.x, s.y - 30, 6, ["#ffe135"], 140, 0.4, 4, 300, "chunk");
        this.shots.splice(i, 1);
      }
    }
    if (!isWitch) {
      for (let i = this.peels.length - 1; i >= 0; i--) {
        const pl = this.peels[i];
        if (Math.hypot(pl.x - p.x, pl.y - p.y) < R) {
          this.burst(pl.x, pl.y, 8, ["#8fd6ff", "#ffe135"], 160, 0.5, 4, 300, "dot");
          this.peels.splice(i, 1);
        }
      }
    }
    this.specialAvocado(R, isWitch);
    const dx = b.x - p.x;
    const dy = b.y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    if (this.bOn && d < R + 30 && b.st !== "dead") {
      const kb = isWitch ? 300 : 900;
      const hit = this.damageBanana(isWitch ? 55 : 36, {
        kx: (dx / d) * kb,
        ky: (dy / d) * kb,
        stun: isWitch ? 1.7 : 2.1,
        gain: 0,
      });
      if (hit) {
        this.burst(b.x, b.y - 60, 30, ["#ffe135", "#fff6a0"], 380, 0.8, 6, 400, "chunk");
        sfx.crit();
      }
    }
  }

  private hurtPlayer(n: number, kx: number, ky: number) {
    const p = this.p;
    if (p.invul > 0 || p.dashT > 0 || p.dead > 0 || this.state !== "playing") return false;
    if (p.hugPhase !== "none") this.endHug(false);
    p.hp = Math.max(0, p.hp - n);
    p.invul = 1.4;
    p.kvx = kx;
    p.kvy = ky;
    this.shake = 15;
    sfx.hurt();
    this.addText(p.x, p.y - 100, `-${n}`, "#ff4d6d", 24);
    this.burst(p.x, p.y - 40, 12, ["#ff4d6d", "#ff9ab0", "#fff"], 240, 0.6, 4, 400, "dot");
    if (Math.random() < 0.5) p.bubble = { text: this.skin === "witch" ? "Ай!" : this.skin === "dog" ? "Кяв!" : this.skin === "olga" ? "Не по плану!" : "Буэээ!", t: 0, dur: 0.9 };
    if (p.hp <= 0) this.die();
    else if (this.bOn && this.clock - this.b.lastTalk > 3 && Math.random() < 0.5) this.say(pick(T_HITP), 1.4);
    return true;
  }

  private die() {
    const p = this.p;
    p.hugPhase = "none";
    p.milkPhase = "none";
    p.dead = 0.001;
    this.state = "lost";
    this.stateT = 0;
    this.endT = 0;
    this.timeScale = 0.4;
    this.slowT = 1.0;
    sfx.lose();
    if (this.bOn) {
      this.say("Я ПОБЕДИЛ! Бананас!", 3);
      this.b.vx = this.b.vy = 0;
    }
    const nb = this.nearestBoss();
    if (!nb || Math.hypot(p.x - nb.x, p.y - nb.y) > 240) {
      p.bubble = {
        text:
          this.skin === "witch"
            ? "Мои бедные шляпа и гордость..."
            : this.skin === "dog"
              ? "Скулю... дайте косточку..."
              : this.skin === "olga"
                ? "Этого не было в расчётах..."
                : "Ууу... я домой...",
        t: 0,
        dur: 2.4,
      };
    } else {
      p.bubble = null;
    }
  }

  private slipPlayer(px: number, py: number) {
    const p = this.p;
    p.slipT = 1.0;
    p.spin = 0.01;
    let vx = p.vx;
    let vy = p.vy;
    const sp = Math.hypot(vx, vy);
    if (sp < 60) {
      const a = rnd(0, TAU);
      vx = Math.cos(a) * 260;
      vy = Math.sin(a) * 260;
    } else {
      vx = (vx / sp) * 360;
      vy = (vy / sp) * 360;
    }
    p.vx = vx;
    p.vy = vy;
    sfx.slip();
    this.addText(p.x, p.y - 100, "СКОЛЬЗКО!", "#ffe135", 20);
    this.burst(px, py - 8, 10, ["#ffe135", "#fff6a0"], 180, 0.5, 4, 300, "chunk");
  }

  /* -------------------------------- banana -------------------------------- */

  private say(text: string, dur = 1.8) {
    this.b.bubble = { text, t: 0, dur };
    this.b.lastTalk = this.clock;
  }

  private setSt(st: BState) {
    const b = this.b;
    b.st = st;
    b.stT = 0;
    b.done = false;
    b.stage = 0;
  }

  private setDizzy(dur: number, kind: "dizzy" | "slip" = "dizzy") {
    const b = this.b;
    this.setSt("dizzy");
    b.dizzyDur = dur;
    b.dizzyKind = kind;
  }

  private enterRoar() {
    const b = this.b;
    const p = this.p;
    this.setSt("roar");
    this.say(pick(T_ROAR), 2.2);
    sfx.roar();
    this.shake = 18;
    this.ring(b.x, b.y - 20, 230, 0.7, "#ff5a3a", 12, false);
    this.burst(b.x, b.y - 60, 30, ["#ff9a3a", "#ffe135", "#fff"], 300, 0.8, 6, 0, "star");
    const dx = p.x - b.x;
    const dy = p.y - b.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 230) {
      p.kvx += (dx / d) * 700;
      p.kvy += (dy / d) * 700;
    }
    this.shots.length = 0;
  }

  private escapeWin() {
    if (this.state !== "playing") return;
    this.state = "won";
    this.stateT = 0;
    this.endT = 0;
    if (this.bOn) {
      this.setDizzy(999);
      this.say("Всё... я устал... дайте компот...", 3);
    }
    this.av?.onEscapeWin();
    sfx.win();
    this.koFlash = 0.2;
    this.shots.length = 0;
    this.burst(this.p.x, this.p.y - 60, 60, ["#ffe135", "#ff9ad5", "#9ad7ff", "#fff"], 420, 1.4, 6, 200, "star");
  }

  private killBanana() {
    const b = this.b;
    this.setSt("dead");
    this.say("Я... был... слишком спелым...", 3);
    if (this.allDown()) this.winFight();
    else {
      this.shake = Math.max(this.shake, 18);
      this.koFlash = 0.15;
      sfx.crit();
    }
    this.burst(b.x, b.y - 70, 70, ["#ffe135", "#fff6a0", "#f2bd0f", "#fff"], 520, 1.2, 7, 500, "chunk");
    this.burst(b.x, b.y - 70, 30, ["#ffe97a", "#fff", "#ff9ad5"], 420, 1.2, 7, 0, "star");
  }

  private damageBanana(
    amount: number,
    o: { kx?: number; ky?: number; stun?: number; gain?: number; silent?: boolean; soft?: boolean } = {}
  ) {
    const b = this.b;
    const p = this.p;
    if (b.st === "intro" || b.st === "roar" || b.st === "dead") return false;
    if (b.st === "jump" && b.stT > 0.45 && b.stT < 1.38) return false;
    const stunned = b.st === "dizzy";
    const kx = o.kx ?? 0;
    const ky = o.ky ?? 0;
    if (b.st !== "charge" && b.st !== "jump") {
      b.vx += kx;
      b.vy += ky;
    }
    if (!o.soft) {
      b.flash = 0.12;
      b.hurtT = 0.18;
    }
    p.special = Math.min(100, p.special + (o.gain ?? 3));

    if (this.mode === "escape") {
      b.slowT = Math.max(b.slowT, 1.6);
      if (!o.silent && Math.random() < 0.18) this.addText(b.x, b.y - 150, "Замедлен!", "#9ad7ff", 16);
    } else {
      const dmg = Math.round(amount * (stunned ? 1.5 : 1));
      b.hp = Math.max(0, b.hp - dmg);
      if (!o.silent) {
        // merge rapid hits into one growing "combo" number
        const lt = this.dmgText;
        if (lt && lt.t < 0.5 && this.texts.includes(lt)) {
          lt.acc = (lt.acc ?? 0) + dmg;
          lt.text = `${lt.acc}${stunned ? "!" : ""}`;
          lt.t = Math.min(lt.t, 0.25);
          lt.size = Math.min(34, 20 + lt.acc * 0.12);
          if (stunned) lt.color = "#ffd23f";
        } else {
          const t = this.addText(b.x + 46 + rnd(-6, 6), b.y - 100, `${dmg}${stunned ? "!" : ""}`, stunned ? "#ffd23f" : "#fff", stunned ? 26 : 20);
          t.acc = dmg;
          this.dmgText = t;
        }
      }
    }
    if (o.stun && o.stun > 0) {
      this.setDizzy(o.stun);
    }
    if (this.mode === "fight") {
      if (b.hp <= 0) {
        this.killBanana();
        return true;
      }
      const ratio = b.hp / b.maxHp;
      const np = ratio > 0.66 ? 1 : ratio > 0.33 ? 2 : 3;
      if (np > b.phase) {
        b.phase = np;
        this.enterRoar();
        return true;
      }
    }
    if (!o.silent && this.clock - b.lastTalk > 2.5 && Math.random() < 0.14) this.say(pick(T_HURT), 1.5);
    return true;
  }

  private bananaSlip(peel: Peel) {
    const b = this.b;
    this.peels.splice(this.peels.indexOf(peel), 1);
    this.setDizzy(1.9, "slip");
    b.vx *= 0.6;
    b.vy *= 0.6;
    sfx.bananaSlip();
    this.shake = 8;
    this.addText(b.x, b.y - 160, "СКОЛЬЗКО!", "#ffe135", 22);
    this.say(pick(T_SLIP), 1.8);
    this.burst(peel.x, peel.y - 6, 14, ["#ffe135", "#fff6a0"], 200, 0.5, 5, 300, "chunk");
    if (this.mode === "fight") {
      this.damageBanana(14, { gain: 12, silent: true });
      this.addText(b.x, b.y - 130, "14", "#ffd23f", 24);
    } else {
      this.p.special = Math.min(100, this.p.special + 12);
    }
  }

  private chooseAttack() {
    const b = this.b;
    const pool = ["charge", "throw"];
    if (b.phase >= 2) pool.push("spray");
    if (b.phase >= 3) pool.push("jump");
    if (this.mode === "escape") pool.push("charge", "throw");
    let choice = pick(pool);
    if (choice === b.lastAtk && pool.length > 2) choice = pick(pool.filter((x) => x !== b.lastAtk));
    b.lastAtk = choice;
    switch (choice) {
      case "charge":
        this.setSt("charge_wind");
        this.say(pick(T_CHARGE), 1.5);
        sfx.charge();
        break;
      case "throw":
        this.setSt("throw");
        this.say(pick(T_THROW), 1.5);
        break;
      case "spray":
        this.setSt("spray");
        this.say(pick(T_SPRAY), 1.7);
        break;
      case "jump":
        this.setSt("jump");
        this.say(pick(T_JUMP), 1.6);
        break;
    }
  }

  private updateBanana(dt: number) {
    if (!this.bOn) return;
    const b = this.b;
    const p = this.p;
    b.stT += dt;
    b.flash = Math.max(0, b.flash - dt);
    b.hurtT = Math.max(0, b.hurtT - dt);
    b.slowT = Math.max(0, b.slowT - dt);
    b.slapCd = Math.max(0, b.slapCd - dt);
    b.squash += (0 - b.squash) * Math.min(1, dt * 10);

    const dx = p.x - b.x;
    const dy = p.y - b.y;
    const dist = Math.hypot(dx, dy) || 1;
    const spdMul = (b.slowT > 0 ? 0.55 : 1) * (this.mode === "escape" ? 1.1 : 1);
    const chaseSpeed = [0, 130, 165, 200][b.phase] * spdMul;
    const lost = this.state === "lost";

    if (b.st === "intro" && this.state === "playing") {
      this.setSt("chase");
      b.atkTimer = 1.4;
    }

    // victory dance after the player lost
    if (lost && b.st !== "dead") {
      b.vx *= 0.9;
      b.vy *= 0.9;
      b.face = dx >= 0 ? 1 : -1;
      b.air = Math.abs(Math.sin(this.clock * 7)) * 22;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      return;
    }

    switch (b.st) {
      case "intro": {
        b.face = dx >= 0 ? 1 : -1;
        break;
      }
      case "chase": {
        b.face = dx >= 0 ? 1 : -1;
        const tvx = (dx / dist) * chaseSpeed;
        const tvy = (dy / dist) * chaseSpeed;
        const f = Math.min(1, dt * 4);
        b.vx += (tvx - b.vx) * f;
        b.vy += (tvy - b.vy) * f;
        b.atkTimer -= dt;
        if (dist < 100 && b.slapCd <= 0) {
          this.setSt("slap");
          this.say(pick(T_SLAP), 0.9);
        } else if (b.atkTimer <= 0) {
          this.chooseAttack();
        }
        if (dist < 44) {
          const l = dist;
          this.hurtPlayer(1, (dx / l) * 420, (dy / l) * 420);
        }
        break;
      }
      case "slap": {
        const wind = [0, 0.45, 0.38, 0.3][b.phase];
        b.vx *= Math.max(0, 1 - dt * 8);
        b.vy *= Math.max(0, 1 - dt * 8);
        b.face = dx >= 0 ? 1 : -1;
        if (b.stT >= wind && !b.done) {
          b.done = true;
          this.ring(b.x, b.y - 30, 104, 0.3, "#ffe135", 8, false);
          this.shake = Math.max(this.shake, 6);
          sfx.swing();
          if (Math.hypot(p.x - b.x, p.y - b.y) < 104) {
            const l = Math.hypot(p.x - b.x, p.y - b.y) || 1;
            this.hurtPlayer(1, ((p.x - b.x) / l) * 560, ((p.y - b.y) / l) * 560);
          }
        }
        if (b.stT >= wind + 0.55) {
          this.setSt("chase");
          b.slapCd = 1.5;
        }
        break;
      }
      case "charge_wind": {
        const wind = [0, 0.95, 0.8, 0.65][b.phase] * (this.mode === "escape" ? 0.9 : 1);
        b.vx *= Math.max(0, 1 - dt * 10);
        b.vy *= Math.max(0, 1 - dt * 10);
        if (b.stT < wind - 0.3) {
          b.cdx = dx / dist;
          b.cdy = dy / dist;
        }
        b.face = b.cdx >= 0 ? 1 : -1;
        if (b.stT >= wind) {
          this.setSt("charge");
        }
        break;
      }
      case "charge": {
        const sp = 640 + b.phase * 40;
        b.vx = b.cdx * sp;
        b.vy = b.cdy * sp;
        b.face = b.cdx >= 0 ? 1 : -1;
        if (Math.random() < 0.8) this.burst(b.x - b.cdx * 20, b.y - 4, 1, ["rgba(255,255,255,.6)"], 30, 0.4, 10, 0, "dot");
        if (!b.done && dist < 52) {
          b.done = true;
          this.hurtPlayer(1, b.cdx * 560, b.cdy * 560);
        }
        const wall =
          (b.cdx < -0.05 && b.x <= MIN_X + 24) ||
          (b.cdx > 0.05 && b.x >= MAX_X - 24) ||
          (b.cdy < -0.05 && b.y <= MIN_Y + 2) ||
          (b.cdy > 0.05 && b.y >= MAX_Y - 2);
        if (wall) {
          this.setDizzy(this.mode === "escape" ? 1.3 : 1.8);
          this.shake = 18;
          sfx.slam();
          this.burst(b.x, b.y - 40, 20, ["#ffe135", "#fff", "#c79a28"], 300, 0.6, 5, 400, "chunk");
          this.addText(b.x, b.y - 160, "БАМ!", "#fff", 28);
          this.say("Ой... стена...", 1.6);
          b.vx = -b.cdx * 120;
          b.vy = -b.cdy * 120;
        } else if (b.stT > 0.85) {
          this.setSt("chase");
          b.atkTimer = 0.6;
        }
        break;
      }
      case "throw": {
        b.vx *= Math.max(0, 1 - dt * 8);
        b.vy *= Math.max(0, 1 - dt * 8);
        b.face = dx >= 0 ? 1 : -1;
        if (b.stT >= 0.55 && !b.done) {
          b.done = true;
          this.throwPeels();
        }
        if (b.stT >= 1.25) {
          this.setSt("chase");
          b.atkTimer = this.attackCooldown();
        }
        break;
      }
      case "spray": {
        b.vx *= Math.max(0, 1 - dt * 8);
        b.vy *= Math.max(0, 1 - dt * 8);
        b.face = dx >= 0 ? 1 : -1;
        const bursts = [0, 3, 4, 5][b.phase];
        const t0 = 0.55;
        const gap = 0.55;
        const n = Math.floor((b.stT - t0) / gap) + 1;
        if (b.stT >= t0 && n > b.stage && b.stage < bursts) {
          const count = [0, 10, 12, 14][b.phase];
          const off = b.stage * 0.31 + Math.atan2(dy, dx);
          const sp = 190 + b.phase * 25;
          for (let i = 0; i < count; i++) {
            const a = off + (i / count) * TAU;
            this.shots.push({ x: b.x, y: b.y - 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 5, rot: rnd(0, TAU) });
          }
          b.stage++;
          sfx.spray();
          this.shake = Math.max(this.shake, 3);
        }
        if (b.stT >= t0 + bursts * gap + 0.35) {
          this.setSt("chase");
          b.atkTimer = this.attackCooldown();
        }
        break;
      }
      case "jump": {
        b.face = dx >= 0 ? 1 : -1;
        const crouch = 0.5;
        const land = 1.4;
        if (b.stT < crouch) {
          b.squash = (b.stT / crouch) * 0.9;
          b.vx *= 0.8;
          b.vy *= 0.8;
          b.air = 0;
        } else if (b.stT < land) {
          const u = (b.stT - crouch) / (land - crouch);
          b.air = 300 * Math.sin(Math.PI * u);
          b.squash = -0.2 * (1 - u);
          if (b.stT < 0.95) {
            // track the player
            const sp = Math.min(560, dist * 5);
            b.vx = (dx / dist) * sp;
            b.vy = (dy / dist) * sp;
          } else {
            b.vx = 0;
            b.vy = 0;
          }
        } else if (!b.done) {
          b.done = true;
          b.air = 0;
          b.vx = b.vy = 0;
          this.shake = 24;
          sfx.slam();
          this.ring(b.x, b.y - 10, 150, 0.45, "#ff5a3a", 14, true);
          this.ring(b.x, b.y - 10, 90, 0.35, "#fff", 6);
          this.burst(b.x, b.y - 10, 28, ["#ffe135", "#fff", "#c79a28"], 340, 0.7, 6, 400, "chunk");
          const d2 = Math.hypot(p.x - b.x, p.y - b.y);
          if (d2 < 150) {
            const l = d2 || 1;
            this.hurtPlayer(2, ((p.x - b.x) / l) * 700, ((p.y - b.y) / l) * 700);
          }
          // a ring of mini bananas
          const cnt = 8;
          for (let i = 0; i < cnt; i++) {
            const a = (i / cnt) * TAU + 0.2;
            this.shots.push({ x: b.x, y: b.y - 10, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, life: 4, rot: rnd(0, TAU) });
          }
          this.setDizzy(1.0);
          b.squash = 0.6;
        }
        break;
      }
      case "dizzy": {
        b.vx *= Math.max(0, 1 - dt * 3.5);
        b.vy *= Math.max(0, 1 - dt * 3.5);
        if (b.dizzyKind === "slip") {
          b.spin += dt * 16;
          b.air = Math.abs(Math.sin(Math.min(1, b.stT / 0.5) * Math.PI)) * 40 * (b.stT < 0.5 ? 1 : 0);
        } else {
          b.air = 0;
        }
        if (b.stT >= b.dizzyDur) {
          b.spin = 0;
          b.air = 0;
          this.setSt("chase");
          b.atkTimer = 0.7;
          if (this.state === "playing") this.say(pick(["Я ещё вернусь!", "Кхм... продолжим!", "Голова кругом..."]), 1.4);
        }
        break;
      }
      case "roar": {
        b.vx *= Math.max(0, 1 - dt * 8);
        b.vy *= Math.max(0, 1 - dt * 8);
        b.face = dx >= 0 ? 1 : -1;
        if (Math.random() < 0.5) this.burst(b.x + rnd(-20, 20), b.y - rnd(20, 120), 1, ["#ff9a3a", "#ffe135"], 80, 0.5, 5, -100, "star");
        if (b.stT >= 1.4) {
          this.setSt("chase");
          b.atkTimer = 0.9;
        }
        break;
      }
      case "dead": {
        b.vx *= Math.max(0, 1 - dt * 4);
        b.vy *= Math.max(0, 1 - dt * 4);
        break;
      }
    }

    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.x = clamp(b.x, MIN_X + 20, MAX_X - 20);
    b.y = clamp(b.y, MIN_Y, MAX_Y);
  }

  private attackCooldown() {
    const b = this.b;
    return ([0, 2.5, 1.9, 1.4][b.phase] + rnd(0, 0.8)) * (this.mode === "escape" ? 0.8 : 1);
  }

  private throwPeels() {
    const b = this.b;
    const p = this.p;
    const count = [0, 3, 4, 5][b.phase] + (this.mode === "escape" ? 1 : 0);
    sfx.throwPeel();
    for (let i = 0; i < count; i++) {
      let tx: number;
      let ty: number;
      if (i === 0) {
        tx = p.x + p.vx * 0.4;
        ty = p.y + p.vy * 0.4;
      } else {
        const a = rnd(0, TAU);
        const r = rnd(50, 190);
        tx = p.x + Math.cos(a) * r;
        ty = p.y + Math.sin(a) * r;
      }
      tx = clamp(tx, MIN_X + 20, MAX_X - 20);
      ty = clamp(ty, MIN_Y + 10, MAX_Y - 10);
      this.peels.push({
        sx: b.x,
        sy: b.y - 40,
        tx,
        ty,
        x: b.x,
        y: b.y,
        t: -i * 0.08,
        dur: 0.7,
        z: 0,
        landed: false,
        age: 0,
        life: 11,
        rot: rnd(0, TAU),
      });
    }
  }

  /* ----------------------------- world updates ----------------------------- */

  private updateBolts(dt: number) {
    const b = this.b;
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const s = this.bolts[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      s.rot += dt * 12;
      s.trail -= dt;
      if (s.trail <= 0) {
        s.trail = 0.03;
        this.parts.push({
          x: s.x,
          y: s.y - 30,
          vx: rnd(-20, 20),
          vy: rnd(-20, 20),
          life: 0.35,
          max: 0.35,
          size: s.kind === "star" ? rnd(2, 4.5) : rnd(2, 3.5),
          color:
            s.kind === "star"
              ? pick(["#d6a8ff", "#ffe97a", "#fff"])
              : s.kind === "poop"
                ? pick(["#8bb04a", "#a5c46a", "#6b4a20"])
                : s.kind === "fact"
                  ? pick(["#9fc2ff", "#ffffff", "#ffe97a"])
                  : "#9fdcff",
          grav: 0,
          kind: s.kind === "star" ? "star" : "dot",
          rot: 0,
          vr: 3,
        });
      }
      let dead = s.life <= 0 || s.x < 0 || s.x > W || s.y < 110 || s.y > H + 30;
      if (!dead && this.av && this.av.st !== "dead") {
        const a = this.av;
        const ac = a.center();
        if (Math.hypot(s.x - ac.x, s.y - ac.y) < 48 + s.r) {
          const l = Math.hypot(s.vx, s.vy) || 1;
          const hit = a.damage(s.dmg, { kx: (s.vx / l) * 50, ky: (s.vy / l) * 50, gain: s.dmg > 8 ? 4 : 2.5 });
          sfx.hitBanana();
          this.burst(s.x, s.y - 30, hit ? 7 : 4, hit ? ["#a3bf58", "#d9eb92"] : ["#fff", "#aaa"], 180, 0.4, 4, 300, "chunk");
          if (s.kind === "poop") this.poopSplat(s.x, s.y, hit, "a");
          if (s.kind === "fact") this.factHit(s.x, s.y, hit, "a");
          dead = true;
        }
      }
      if (!dead && this.bOn && b.st !== "dead" && !(b.st === "jump" && b.stT > 0.45 && b.stT < 1.38)) {
        const c = this.bananaCenter();
        if (Math.hypot(s.x - c.x, s.y - c.y) < 46 + s.r) {
          const l = Math.hypot(s.vx, s.vy) || 1;
          const hit = this.damageBanana(s.dmg, { kx: (s.vx / l) * 70, ky: (s.vy / l) * 70, gain: s.dmg > 8 ? 4 : 2.5 });
          sfx.hitBanana();
          this.burst(s.x, s.y - 30, hit ? 7 : 4, hit ? ["#ffe135", "#fff6a0"] : ["#fff", "#aaa"], 180, 0.4, 4, 300, "chunk");
          if (s.kind === "poop") this.poopSplat(s.x, s.y, hit, "b");
          if (s.kind === "fact") this.factHit(s.x, s.y, hit, "b");
          dead = true;
        }
      }
      if (dead) this.bolts.splice(i, 1);
    }
  }

  private updateShots(dt: number) {
    const p = this.p;
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      s.rot += dt * 9;
      let dead = s.life <= 0 || s.x < -20 || s.x > W + 20 || s.y < 110 || s.y > H + 30;
      // the shot is drawn 30px above its ground position; the player's body is ~90px tall
      if (!dead && Math.hypot(s.x - p.x, s.y - 30 - (p.y - 40)) < 24) {
        const l = Math.hypot(s.vx, s.vy) || 1;
        if (this.hurtPlayer(1, (s.vx / l) * 380, (s.vy / l) * 380)) {
          dead = true;
          if (s.kind === "avo") {
            p.slowT = Math.max(p.slowT, 1.8);
            this.addText(p.x, p.y - 118, "ЛИПКО!", "#b6d85a", 20);
            this.burst(p.x, p.y - 40, 16, ["#a3bf58", "#d9eb92", "#6f8a34"], 200, 0.6, 5, 400, "chunk");
          }
        }
      }
      if (dead) this.shots.splice(i, 1);
    }
  }

  private updatePeels(dt: number) {
    const p = this.p;
    const b = this.b;
    for (let i = this.peels.length - 1; i >= 0; i--) {
      const pl = this.peels[i];
      if (!pl.landed) {
        pl.t += dt;
        if (pl.t < 0) {
          pl.x = b.x;
          pl.y = b.y;
          continue;
        }
        const u = Math.min(1, pl.t / pl.dur);
        pl.x = pl.sx + (pl.tx - pl.sx) * u;
        pl.y = pl.sy + (pl.ty - pl.sy) * u;
        pl.z = Math.sin(Math.PI * u) * 120;
        pl.rot += dt * 12;
        if (u >= 1) {
          pl.landed = true;
          pl.x = pl.tx;
          pl.y = pl.ty;
          pl.z = 0;
          this.burst(pl.x, pl.y - 4, 6, ["#ffe135", "#fff6a0"], 100, 0.3, 4, 200, "dot");
        }
        continue;
      }
      pl.age += dt;
      pl.life -= dt;
      if (pl.life <= 0) {
        this.peels.splice(i, 1);
        continue;
      }
      // player slip
      if (p.slipT <= 0 && p.dashT <= 0 && p.dead === 0 && this.state === "playing") {
        if (Math.hypot(p.x - pl.x, p.y - pl.y) < 22) {
          this.peels.splice(i, 1);
          this.slipPlayer(pl.x, pl.y);
          continue;
        }
      }
      // banana slip
      if (this.bOn && this.state === "playing" && (b.st === "chase" || b.st === "charge" || b.st === "slap") && pl.age > 0.8) {
        if (Math.hypot(b.x - pl.x, b.y - pl.y) < 36) {
          this.bananaSlip(pl);
          continue;
        }
      }
      // the avocado is not immune to his friend's peels either
      if (this.av && pl.age > 0.8 && this.av.canSlip() && Math.hypot(this.av.x - pl.x, this.av.y - pl.y) < 40) {
        this.peels.splice(i, 1);
        this.av.slip(pl.x, pl.y);
        continue;
      }
    }
  }

  private updatePickups(dt: number) {
    const p = this.p;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const h = this.pickups[i];
      h.t += dt;
      if (p.dead === 0 && Math.hypot(p.x - h.x, p.y - h.y) < 30) {
        this.pickups.splice(i, 1);
        if (p.hp < p.maxHp) p.hp++;
        sfx.heal();
        this.addText(p.x, p.y - 100, "+1", "#7dff9a", 24);
        this.burst(h.x, h.y - 20, 14, ["#ff6f91", "#fff", "#ffb3c6"], 200, 0.7, 5, 0, "star");
      }
    }
  }

  private updateFx(dt: number) {
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const q = this.parts[i];
      q.life -= dt;
      if (q.life <= 0) {
        this.parts.splice(i, 1);
        continue;
      }
      q.vy += q.grav * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.rot += q.vr * dt;
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.t += dt;
      t.y -= 38 * dt;
      t.x = clamp(t.x, 70, W - 70);
      t.y = Math.max(t.y, 130);
      if (t.t >= t.dur) this.texts.splice(i, 1);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].t += dt;
      if (this.rings[i].t >= this.rings[i].dur) this.rings.splice(i, 1);
    }
    for (let i = this.puddles.length - 1; i >= 0; i--) {
      this.puddles[i].t += dt;
      if (this.puddles[i].t >= this.puddles[i].dur) this.puddles.splice(i, 1);
    }
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].t += dt;
      if (this.slashes[i].t >= this.slashes[i].dur) this.slashes.splice(i, 1);
    }
  }

  private burst(
    x: number,
    y: number,
    n: number,
    colors: string[],
    speed: number,
    life: number,
    size: number,
    grav: number,
    kind: Particle["kind"]
  ) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU);
      const s = rnd(speed * 0.3, speed);
      this.parts.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - (grav > 0 ? speed * 0.25 : 0),
        life: rnd(life * 0.6, life),
        max: life,
        size: rnd(size * 0.6, size),
        color: pick(colors),
        grav,
        kind,
        rot: rnd(0, TAU),
        vr: rnd(-8, 8),
      });
    }
  }

  private ring(x: number, y: number, maxR: number, dur: number, color: string, width: number, fill = false) {
    this.rings.push({ x, y, maxR, t: 0, dur, color, width, fill });
  }

  private addText(x: number, y: number, text: string, color: string, size: number) {
    const t: FText = { x, y, text, t: 0, dur: 1.1, color, size };
    this.texts.push(t);
    return t;
  }

  /* --------------------------------- finish -------------------------------- */

  private finish() {
    if (this.ended) return;
    this.ended = true;
    const win = this.state === "won";
    const time = this.elapsed;
    let newRecord = false;
    try {
      const key = bestKey(this.mode, this.opp);
      const prev = parseFloat(localStorage.getItem(key) || "");
      if (this.mode === "fight") {
        if (win && (isNaN(prev) || time < prev)) {
          localStorage.setItem(key, time.toFixed(2));
          newRecord = true;
        }
      } else if (isNaN(prev) || time > prev) {
        localStorage.setItem(key, time.toFixed(2));
        newRecord = time > 5;
      }
    } catch {
      /* ignore */
    }
    this.opts.onEnd({
      win,
      mode: this.mode,
      opponent: this.opp,
      skin: this.skin,
      time,
      hpLeft: this.p.hp,
      newRecord,
    });
  }

  /* -------------------------------- rendering ------------------------------- */

  private render() {
    const ctx = this.ctx;
    const k = this.k;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, W, H);

    ctx.save();
    if (this.shake > 0) {
      ctx.translate(rnd(-1, 1) * this.shake * 0.5, rnd(-1, 1) * this.shake * 0.5);
    }
    ctx.drawImage(this.bg, 0, 0, W, H);

    this.renderGround(ctx);

    // entities sorted by y
    const list: Array<{ y: number; draw: () => void }> = [{ y: this.p.y, draw: () => this.renderPlayer(ctx) }];
    if (this.bOn) list.push({ y: this.b.y, draw: () => this.renderBanana(ctx) });
    if (this.p.milkPhase !== "none") list.push({ y: this.p.babyY, draw: () => this.renderBaby(ctx) });
    if (this.av) {
      const a = this.av;
      list.push({ y: a.y, draw: () => a.draw(ctx) });
    }
    list.sort((a, b) => a.y - b.y);
    for (const e of list) e.draw();

    this.renderAir(ctx);
    ctx.restore();

    this.renderHUD(ctx);
    this.renderOverlay(ctx);
  }

  private renderGround(ctx: CanvasRenderingContext2D) {
    const b = this.b;
    this.av?.drawGround(ctx);

    // milk puddles from baby Sofia
    for (const q of this.puddles) {
      const a = clamp(1 - q.t / q.dur, 0, 1);
      const grow = 0.7 + 0.3 * Math.min(1, q.t * 4);
      ctx.fillStyle = `rgba(255,255,255,${0.55 * a})`;
      ctx.strokeStyle = `rgba(180,210,245,${0.8 * a})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(q.x, q.y, q.r * grow, q.r * 0.4 * grow, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }

    // telegraphs
    ctx.save();
    if (b.st === "charge_wind") {
      const wind = [0, 0.95, 0.8, 0.65][b.phase] * (this.mode === "escape" ? 0.9 : 1);
      const prog = clamp(b.stT / wind, 0, 1);
      const len = 800;
      ctx.translate(b.x, b.y);
      ctx.rotate(Math.atan2(b.cdy, b.cdx));
      ctx.fillStyle = `rgba(255,50,40,${0.12 + 0.12 * Math.sin(this.clock * 30) * (b.stT > wind - 0.3 ? 1 : 0.3)})`;
      ctx.fillRect(0, -30, len, 60);
      ctx.fillStyle = `rgba(255,60,40,${0.18 + 0.3 * prog})`;
      ctx.fillRect(0, -30, len * prog, 60);
      ctx.strokeStyle = "rgba(255,90,70,.9)";
      ctx.lineWidth = 3;
      ctx.setLineDash([14, 10]);
      ctx.strokeRect(0, -30, len, 60);
      ctx.setLineDash([]);
    }
    ctx.restore();

    if (b.st === "slap") {
      const wind = [0, 0.45, 0.38, 0.3][b.phase];
      const prog = clamp(b.stT / wind, 0, 1);
      ctx.fillStyle = `rgba(255,70,40,${0.12 + 0.28 * prog})`;
      ctx.strokeStyle = "rgba(255,90,60,.9)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(b.x, b.y - 10, 104, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
    if (b.st === "jump" && b.stT > 0.5) {
      const prog = clamp((b.stT - 0.5) / 0.9, 0, 1);
      const locked = b.stT >= 0.95;
      ctx.fillStyle = `rgba(255,70,40,${0.1 + 0.3 * prog})`;
      ctx.strokeStyle = locked ? "rgba(255,60,40,1)" : "rgba(255,200,60,.9)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(b.x, b.y - 10, 150, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(255,70,40,.5)";
      ctx.beginPath();
      ctx.arc(b.x, b.y - 10, 150 * prog, 0, TAU);
      ctx.fill();
    }

    // pickups (hearts)
    for (const h of this.pickups) {
      const bob = Math.sin(h.t * 4) * 4;
      ctx.fillStyle = "rgba(0,0,0,.3)";
      ctx.beginPath();
      ctx.ellipse(h.x, h.y, 14, 5, 0, 0, TAU);
      ctx.fill();
      ctx.save();
      ctx.shadowColor = "#ff6f91";
      ctx.shadowBlur = 16;
      drawHeart(ctx, h.x, h.y - 24 + bob, 1.9, "#ff4d6d");
      ctx.restore();
    }

    // peels
    for (const pl of this.peels) {
      if (!pl.landed) {
        if (pl.t < 0) continue;
        // landing marker
        const u = clamp(pl.t / pl.dur, 0, 1);
        ctx.strokeStyle = `rgba(255,225,53,${0.35 + 0.5 * u})`;
        ctx.fillStyle = `rgba(255,225,53,${0.08 + 0.18 * u})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(pl.tx, pl.ty, 22, 0, TAU);
        ctx.fill();
        ctx.stroke();
      } else {
        const blink = pl.life < 2 ? (Math.sin(this.clock * 20) > 0 ? 1 : 0.35) : 1;
        const glow = Math.max(0, 0.5 + 0.5 * Math.sin(this.clock * 4 + pl.tx));
        drawPeel(ctx, pl.x, pl.y, 1, blink, glow * 0.6);
      }
    }
  }

  private renderPlayer(ctx: CanvasRenderingContext2D) {
    const p = this.p;
    const cp = this.cp;
    cp.t = this.clock;
    cp.moving = p.mv;
    cp.face = p.face;
    cp.lookX = Math.cos(p.aim);
    cp.lookY = Math.sin(p.aim);
    cp.alpha = p.invul > 0 && p.dead === 0 ? (Math.sin(this.clock * 45) > 0 ? 0.35 : 1) : 1;
    cp.spin = p.slipT > 0 ? p.spin : 0;
    cp.cast = p.castT > 0 ? Math.min(1, p.castT * 6) : 0;
    cp.aim = p.meleeT >= 0 ? p.meleeAng : p.aim;
    cp.swing = p.meleeT >= 0 ? easeOut(clamp(p.meleeT, 0, 1)) : -1;
    cp.dead = p.dead;
    cp.wail = p.wailT > 0;
    cp.hug = p.hugPhase !== "none";
    cp.open = p.milkPhase !== "none";
    let hop = 0;
    if (p.slipT > 0) hop = Math.abs(Math.sin((1 - p.slipT) * 6)) * 14;
    else if (p.dashT > 0) hop = 6;
    if (this.state === "won") {
      hop = Math.abs(Math.sin(this.clock * 9)) * 16;
      cp.cast = 1;
    }
    if (p.hugPhase === "leap") hop = Math.sin(Math.min(1, p.hugT / 0.4) * Math.PI) * 46;
    cp.hop = hop;
    if (p.slowT > 0) {
      // sticky avocado goo under the feet
      ctx.fillStyle = `rgba(150,190,70,${Math.min(0.65, p.slowT * 0.8)})`;
      ctx.strokeStyle = `rgba(60,90,20,${Math.min(0.6, p.slowT)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 1, 30, 10, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
    drawCharacter(ctx, this.skin, p.x, p.y, cp, 0.9);
  }

  private renderBanana(ctx: CanvasRenderingContext2D) {
    const b = this.b;
    const bp = this.bp;
    const p = this.p;
    const dx = p.x - b.x;
    const dy = p.y - b.y;
    const l = Math.hypot(dx, dy) || 1;
    bp.t = this.clock;
    bp.face = b.face;
    bp.lookX = dx / l;
    bp.lookY = dy / l;
    bp.flash = b.flash > 0 ? 1 : 0;
    bp.phase = b.phase;
    bp.speed = 1;
    const sp = Math.hypot(b.vx, b.vy);
    bp.moving = b.st === "chase" ? clamp(sp / 130, 0, 1.2) : b.st === "charge" ? 1.6 : b.st === "dizzy" ? clamp(sp / 200, 0, 1) : 0;
    bp.speed = b.st === "charge" ? 1.8 : 1;
    bp.windup = 0;
    bp.armL = 0;
    bp.armR = 0;
    bp.mouth = 0.25;
    bp.mood = b.hurtT > 0 ? "hurt" : "angry";
    bp.lean = 0;
    bp.air = b.air;
    bp.rot = 0;
    bp.spin = 0;
    bp.squash = b.squash;
    bp.peeled = 0;
    bp.stars = false;
    const sgn = b.cdx >= 0 ? 1 : -1;
    switch (b.st) {
      case "intro":
        bp.armR = 0.6 + 0.4 * Math.sin(this.clock * 8);
        bp.mouth = 0.6;
        break;
      case "chase":
        bp.lean = 0.08 * (dx >= 0 ? 1 : -1) * b.face;
        break;
      case "slap": {
        const wind = [0, 0.45, 0.38, 0.3][b.phase];
        bp.armR = b.stT < wind ? clamp(b.stT / wind, 0, 1) : 0;
        bp.armL = bp.armR * 0.5;
        bp.mouth = 0.7;
        bp.windup = b.stT < wind ? b.stT / wind : 0;
        bp.lean = (b.stT < wind ? -0.15 : 0.2) * b.face;
        break;
      }
      case "charge_wind": {
        const wind = [0, 0.95, 0.8, 0.65][b.phase] * (this.mode === "escape" ? 0.9 : 1);
        bp.windup = clamp(b.stT / wind, 0, 1);
        bp.armL = bp.armR = 0.3;
        bp.mouth = 0.9;
        bp.lean = -0.25 * sgn * b.face;
        break;
      }
      case "charge":
        bp.lean = 0.42 * sgn * b.face;
        bp.armL = bp.armR = 0;
        bp.mouth = 1;
        bp.windup = 0.4;
        break;
      case "throw":
        bp.armR = b.stT < 0.55 ? clamp(b.stT / 0.55, 0, 1) : Math.max(0, 1 - (b.stT - 0.55) * 4);
        bp.mouth = 0.5;
        break;
      case "spray":
        bp.armL = bp.armR = 1;
        bp.mouth = 0.8;
        bp.windup = b.stT < 0.55 ? b.stT / 0.55 : 0;
        break;
      case "jump":
        bp.armL = bp.armR = b.stT > 0.5 ? 1 : 0.3;
        bp.mouth = 1;
        break;
      case "dizzy":
        bp.mood = "dizzy";
        bp.stars = b.dizzyKind === "dizzy";
        bp.spin = b.spin;
        bp.armL = bp.armR = 0.15 + 0.1 * Math.sin(this.clock * 6);
        break;
      case "roar":
        bp.armL = bp.armR = 1;
        bp.mouth = 1;
        bp.windup = 0.7;
        break;
      case "dead": {
        const u = clamp(b.stT / 0.9, 0, 1);
        bp.mood = "dizzy";
        bp.rot = -easeOut(u) * (Math.PI / 2) * b.face;
        bp.air = -easeOut(u) * 52;
        bp.peeled = b.stT > 0.8 ? 1 : 0;
        bp.stars = b.stT > 0.9;
        bp.armL = bp.armR = 0;
        break;
      }
    }
    if (this.state === "lost" && b.st !== "dead") {
      bp.armL = bp.armR = 1;
      bp.mouth = 1;
      bp.mood = "angry";
      bp.flash = 0;
    }
    drawBanana(ctx, b.x, b.y, bp, 0.95);
  }

  private renderBaby(ctx: CanvasRenderingContext2D) {
    const p = this.p;
    if (p.milkPhase === "none") return;
    const g = this.babyGeom();
    let pop = 1;
    let hop = 0;
    if (p.milkPhase === "out") {
      const u = clamp(p.milkT / 0.4, 0, 1);
      pop = 0.35 + 0.65 * easeOut(u);
      hop = Math.sin(Math.PI * u) * 34;
    } else if (p.milkPhase === "pour") {
      hop = Math.abs(Math.sin(this.clock * 10)) * 2.5;
    } else {
      const u = clamp(p.milkT / 0.35, 0, 1);
      pop = 1 - 0.65 * u * u;
      hop = Math.sin(Math.PI * u) * 26;
    }
    drawBaby(ctx, p.babyX, p.babyY, { t: this.clock, face: g.face, aim: g.aim, pour: p.milkPhase === "pour" ? 1 : 0, pop, hop }, 0.95);
  }

  private renderMilk(ctx: CanvasRenderingContext2D) {
    const p = this.p;
    if (p.milkPhase !== "pour") return;
    const g = this.babyGeom();
    if (!g.t) return;
    const tip = g.tip;
    let ex = g.t.x;
    let ey = g.t.y - 70;
    if (g.dist > 560) {
      // out of range: the stream falls short
      const dx = ex - tip.x;
      const dy = ey - tip.y;
      const d = Math.hypot(dx, dy) || 1;
      ex = tip.x + (dx / d) * 320;
      ey = tip.y + (dy / d) * 320 + 60;
    }
    const cx = (tip.x + ex) / 2;
    const cy = Math.min(tip.y, ey) - 70;
    ctx.save();
    ctx.lineCap = "round";
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo(cx, cy, ex, ey);
    };
    path();
    ctx.strokeStyle = "rgba(150,185,230,.55)";
    ctx.lineWidth = 11;
    ctx.stroke();
    path();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 7.5;
    ctx.setLineDash([16, 7]);
    ctx.lineDashOffset = -this.clock * 220;
    ctx.stroke();
    ctx.setLineDash([]);
    path();
    ctx.strokeStyle = "rgba(255,255,255,.92)";
    ctx.lineWidth = 4;
    ctx.stroke();
    // splashes where the milk lands
    ctx.fillStyle = "rgba(255,255,255,.9)";
    for (let i = 0; i < 6; i++) {
      const a = this.clock * 7 + i * 1.05;
      ctx.beginPath();
      ctx.arc(ex + Math.cos(a) * (10 + (i % 3) * 5), ey + Math.sin(a) * 6 + (i % 2) * 6, 2.6 + (i % 3), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  private renderConfusion(ctx: CanvasRenderingContext2D) {
    const draw = (n: number, x: number, y: number) => {
      for (let i = 0; i < n; i++) {
        const a = this.clock * 3 + i * 2.1;
        this.outlined(ctx, "?", x + Math.cos(a) * 22, y + Math.sin(a) * 6 + Math.sin(this.clock * 6 + i) * 3, 22, "#ffe97a");
      }
    };
    if (this.bOn && this.conf.b.n > 0 && this.b.st !== "dead") draw(this.conf.b.n, this.b.x, this.b.y - 172 - this.b.air);
    if (this.av && this.conf.a.n > 0 && this.av.st !== "dead") draw(this.conf.a.n, this.av.x, this.av.y - 165);
  }

  private renderAir(ctx: CanvasRenderingContext2D) {
    const b = this.b;

    // flying peels
    for (const pl of this.peels) {
      if (pl.landed || pl.t < 0) continue;
      ctx.save();
      ctx.translate(pl.x, pl.y - pl.z - 30 * (1 - clamp(pl.t / pl.dur, 0, 1)));
      ctx.rotate(pl.rot);
      drawPeel(ctx, 0, 0, 0.9, 1, 0);
      ctx.restore();
    }

    // enemy mini bananas
    for (const s of this.shots) {
      ctx.fillStyle = "rgba(0,0,0,.25)";
      ctx.beginPath();
      ctx.ellipse(s.x, s.y + 2, 9, 4, 0, 0, TAU);
      ctx.fill();
      ctx.save();
      if (s.kind === "avo") {
        ctx.shadowColor = "#b6d85a";
        ctx.shadowBlur = 10;
        drawAvoChunk(ctx, s.x, s.y - 30, 13, s.rot);
      } else {
        ctx.shadowColor = "#ffe135";
        ctx.shadowBlur = 10;
        drawMiniBanana(ctx, s.x, s.y - 30, 11, s.rot);
      }
      ctx.restore();
    }

    // player's bolts
    for (const s of this.bolts) {
      ctx.fillStyle = "rgba(0,0,0,.2)";
      ctx.beginPath();
      ctx.ellipse(s.x, s.y + 2, 8, 3.5, 0, 0, TAU);
      ctx.fill();
      ctx.save();
      if (s.kind === "star") {
        ctx.shadowColor = "#c58bff";
        ctx.shadowBlur = 16;
        ctx.fillStyle = "#ffe97a";
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 1.6;
        drawStar(ctx, s.x, s.y - 30, s.r + 3, 5, 0.5, s.rot);
        ctx.fill();
        ctx.stroke();
      } else if (s.kind === "fact") {
        ctx.shadowColor = "#7aa8ff";
        ctx.shadowBlur = 12;
        drawFactCard(ctx, s.x, s.y - 30, s.r + 2, Math.sin(this.clock * 9 + s.x * 0.05) * 0.18, ["!", "?", "i"][s.g ?? 0]);
      } else if (s.kind === "poop") {
        ctx.shadowColor = "#a5c46a";
        ctx.shadowBlur = 8;
        drawPoop(ctx, s.x, s.y - 30, s.r + 1, s.rot * 0.6);
      } else {
        ctx.shadowColor = "#7fd0ff";
        ctx.shadowBlur = 14;
        ctx.translate(s.x, s.y - 30);
        ctx.rotate(Math.atan2(s.vy, s.vx) - Math.PI / 2);
        ctx.fillStyle = "#8fd6ff";
        ctx.strokeStyle = "#e9f8ff";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -s.r * 1.5);
        ctx.quadraticCurveTo(s.r * 1.1, 0, 0, s.r);
        ctx.quadraticCurveTo(-s.r * 1.1, 0, 0, -s.r * 1.5);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // rings
    for (const r of this.rings) {
      const u = r.t / r.dur;
      const rad = r.maxR * easeOut(u);
      ctx.save();
      ctx.globalAlpha = 1 - u;
      if (r.fill) {
        const g = ctx.createRadialGradient(r.x, r.y, rad * 0.4, r.x, r.y, rad);
        g.addColorStop(0, "rgba(255,255,255,0)");
        g.addColorStop(1, r.color + "88");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(r.x, r.y, rad, 0, TAU);
        ctx.fill();
      }
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.width * (1 - u * 0.6);
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // slashes
    for (const s of this.slashes) {
      const u = s.t / s.dur;
      const sweep = easeOut(clamp(u * 1.5, 0, 1));
      const a0 = s.ang - 1.35;
      const a1 = a0 + 2.7 * sweep;
      ctx.save();
      ctx.globalAlpha = 1 - u * u;
      ctx.lineCap = "round";
      ctx.strokeStyle = s.color;
      ctx.shadowColor = s.color;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 16 * (1 - u * 0.5);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r ?? 72, Math.max(a0, a1 - 1.6), a1);
      ctx.stroke();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r ?? 72, Math.max(a0, a1 - 1.0), a1);
      ctx.stroke();
      ctx.restore();
    }

    // particles
    for (const q of this.parts) {
      const u = q.life / q.max;
      ctx.globalAlpha = Math.max(0, Math.min(1, u * 1.6));
      ctx.fillStyle = q.color;
      if (q.kind === "dot") {
        ctx.beginPath();
        ctx.arc(q.x, q.y, q.size * (0.4 + 0.6 * u), 0, TAU);
        ctx.fill();
      } else if (q.kind === "star") {
        drawStar(ctx, q.x, q.y, q.size * (0.5 + u), 4, 0.4, q.rot);
        ctx.fill();
      } else if (q.kind === "heart") {
        drawHeart(ctx, q.x, q.y, (q.size / 8) * (0.5 + 0.5 * u), q.color, "#7a1030");
      } else {
        ctx.save();
        ctx.translate(q.x, q.y);
        ctx.rotate(q.rot);
        ctx.fillRect(-q.size, -q.size * 0.5, q.size * 2, q.size);
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;

    this.renderMilk(ctx);
    this.renderConfusion(ctx);
    // avocado pit in flight + speech bubbles
    this.av?.drawAir(ctx);
    this.av?.drawBubble(ctx);
    if (b.bubble) {
      const u = b.bubble.t / b.bubble.dur;
      const a = u < 0.08 ? u / 0.08 : u > 0.85 ? (1 - u) / 0.15 : 1;
      drawBubble(ctx, b.bubble.text, b.x, b.y - 168 - b.air * 0.6, clamp(a, 0, 1));
    }
    const pb = this.p.bubble;
    if (pb) {
      const u = pb.t / pb.dur;
      const a = u < 0.1 ? u / 0.1 : u > 0.8 ? (1 - u) / 0.2 : 1;
      drawBubble(ctx, pb.text, this.p.x, this.p.y - 112, clamp(a, 0, 1));
    }

    // floating texts
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const t of this.texts) {
      const u = t.t / t.dur;
      ctx.globalAlpha = u > 0.7 ? (1 - u) / 0.3 : 1;
      const sc = u < 0.15 ? 0.6 + u * 3 : 1;
      ctx.font = `900 ${t.size * sc}px Rubik, system-ui, sans-serif`;
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#1b1033";
      ctx.lineJoin = "round";
      // keep wide texts fully inside the arena
      const hw = ctx.measureText(t.text).width / 2 + 10;
      const tx = clamp(t.x, hw, W - hw);
      ctx.strokeText(t.text, tx, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, tx, t.y);
    }
    ctx.globalAlpha = 1;

    // screen flash
    if (this.koFlash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${Math.min(0.6, this.koFlash * 2)})`;
      ctx.fillRect(-20, -20, W + 40, H + 40);
    }
  }

  private outlined(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, fill: string, stroke = "#1b1033") {
    ctx.font = `900 ${size}px Rubik, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(4, size * 0.16);
    ctx.strokeStyle = stroke;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
  }

  private renderHUD(ctx: CanvasRenderingContext2D) {
    const p = this.p;
    const b = this.b;
    const isWitch = this.skin === "witch";
    const skinInfo = SKINS.find((s) => s.id === this.skin)!;
    const spName = skinInfo.special.toUpperCase();
    const accent = isWitch ? "#b57bff" : this.skin === "dog" ? "#ffa84d" : this.skin === "olga" ? "#46d6b4" : "#58b6ff";

    // hearts
    ctx.fillStyle = "rgba(10,4,25,.55)";
    ctx.beginPath();
    ctx.roundRect(10, 10, 232, 64, 14);
    ctx.fill();
    for (let i = 0; i < p.maxHp; i++) {
      drawHeart(ctx, 34 + i * 34, 32, 1.55, i < p.hp ? "#ff3b5c" : "rgba(255,255,255,.16)", i < p.hp ? "#3b0a1a" : "rgba(0,0,0,.35)");
    }
    // special meter
    const full = p.special >= 100 && p.dead === 0 && this.state === "playing";
    ctx.fillStyle = "rgba(0,0,0,.5)";
    ctx.beginPath();
    ctx.roundRect(20, 52, 212, 15, 8);
    ctx.fill();
    const g = ctx.createLinearGradient(20, 0, 232, 0);
    g.addColorStop(0, accent);
    g.addColorStop(1, isWitch ? "#ff9ad5" : this.skin === "dog" ? "#ffe0b0" : this.skin === "olga" ? "#d4fff3" : "#9ae7ff");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(20, 52, Math.max(10, 212 * (p.special / 100)), 15, 8);
    ctx.fill();
    ctx.strokeStyle = full ? `rgba(255,255,255,${0.6 + 0.4 * Math.sin(this.clock * 12)})` : "rgba(255,255,255,.4)";
    ctx.lineWidth = full ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.roundRect(20, 52, 212, 15, 8);
    ctx.stroke();
    ctx.font = "800 11px Rubik, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff";
    ctx.fillText(full ? `${spName} — жми E!` : spName, 126, 60);

    // top-centre bar
    const bw = 400;
    const bx = W / 2 - bw / 2;
    const by = 16;
    ctx.fillStyle = "rgba(10,4,25,.6)";
    ctx.beginPath();
    ctx.roundRect(bx - 12, by - 8, bw + 24, this.opp === "duo" && this.mode === "fight" ? 88 : 62, 16);
    ctx.fill();
    if (this.mode === "fight" && this.opp !== "banana") {
      this.renderBossBars(ctx, bx, by, bw);
    } else if (this.mode === "fight") {
      ctx.fillStyle = "rgba(0,0,0,.5)";
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, 22, 11);
      ctx.fill();
      const r = b.hp / b.maxHp;
      const lag = b.lagHp / b.maxHp;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.roundRect(bx, by, Math.max(0, bw * lag), 22, 11);
      ctx.fill();
      const gg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      gg.addColorStop(0, "#ffe135");
      gg.addColorStop(1, r < 0.34 ? "#ff6a3d" : "#ffb21a");
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.roundRect(bx, by, Math.max(0, bw * r), 22, 11);
      ctx.fill();
      ctx.strokeStyle = "#2a1f00";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, 22, 11);
      ctx.stroke();
      // phase ticks
      ctx.strokeStyle = "rgba(0,0,0,.45)";
      ctx.lineWidth = 2;
      for (const f of [0.33, 0.66]) {
        ctx.beginPath();
        ctx.moveTo(bx + bw * f, by + 2);
        ctx.lineTo(bx + bw * f, by + 20);
        ctx.stroke();
      }
      ctx.font = "800 13px Rubik, system-ui, sans-serif";
      ctx.fillStyle = "#fff";
      ctx.fillText(`БАНАН · стадия спелости ${b.phase}/3`, W / 2, by + 38);
    } else {
      const rem = Math.max(0, ESCAPE_TIME - this.elapsed);
      const f = clamp(this.elapsed / ESCAPE_TIME, 0, 1);
      ctx.fillStyle = "rgba(0,0,0,.5)";
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, 22, 11);
      ctx.fill();
      const gg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      gg.addColorStop(0, "#5ef0c0");
      gg.addColorStop(1, "#ff9ad5");
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.roundRect(bx, by, Math.max(10, bw * f), 22, 11);
      ctx.fill();
      ctx.strokeStyle = "#0e2a24";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, 22, 11);
      ctx.stroke();
      ctx.font = "900 15px Rubik, system-ui, sans-serif";
      ctx.fillStyle = "#fff";
      const who = this.opp === "banana" ? "банан" : this.opp === "avocado" ? "авокадо" : "банан и авокадо";
      const stage = this.av ? this.av.phase : b.phase;
      ctx.fillText(`ПОБЕГ · осталось ${Math.ceil(rem)} с · ${who}: ${stage}/3`, W / 2, by + 38);
    }

    // abilities
    const icons: Array<{ label: string; cd: number; kind: number; ready: boolean }> = [
      { label: "ЛКМ", cd: p.atkCd / (isWitch ? 0.3 : this.skin === "dog" ? 0.4 : this.skin === "olga" ? 0.32 : 0.33), kind: 0, ready: true },
      { label: "ПКМ", cd: p.meleeCd / 0.62, kind: 1, ready: true },
      { label: "Shift", cd: p.dashCd / DASH_CD, kind: 2, ready: true },
      { label: "E", cd: 1 - p.special / 100, kind: 3, ready: full },
    ];
    const sz = 44;
    const gap = 8;
    const x0 = W - 12 - (icons.length * (sz + gap) - gap);
    ctx.fillStyle = "rgba(10,4,25,.55)";
    ctx.beginPath();
    ctx.roundRect(x0 - 8, 10, icons.length * (sz + gap) - gap + 16, 78, 14);
    ctx.fill();
    icons.forEach((ic, i) => {
      const x = x0 + i * (sz + gap);
      const y = 16;
      ctx.fillStyle = "rgba(255,255,255,.12)";
      ctx.beginPath();
      ctx.roundRect(x, y, sz, sz, 10);
      ctx.fill();
      this.glyph(ctx, ic.kind, x + sz / 2, y + sz / 2, accent, ic.kind === 3 && !full ? 0.4 : 1);
      if (ic.cd > 0.001) {
        ctx.fillStyle = "rgba(10,4,25,.65)";
        ctx.beginPath();
        ctx.roundRect(x, y, sz, sz * clamp(ic.cd, 0, 1), 10);
        ctx.fill();
      }
      ctx.strokeStyle = ic.kind === 3 && full ? `rgba(255,255,255,${0.6 + 0.4 * Math.sin(this.clock * 12)})` : "rgba(255,255,255,.35)";
      ctx.lineWidth = ic.kind === 3 && full ? 3 : 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y, sz, sz, 10);
      ctx.stroke();
      ctx.font = "700 10px Rubik, system-ui, sans-serif";
      ctx.fillStyle = "rgba(255,255,255,.85)";
      ctx.textAlign = "center";
      ctx.fillText(ic.label, x + sz / 2, y + sz + 12);
    });
    // mute hint
    if (isMuted()) {
      ctx.font = "700 11px Rubik, system-ui, sans-serif";
      ctx.fillStyle = "rgba(255,255,255,.7)";
      ctx.textAlign = "left";
      ctx.fillText("🔇 звук выкл (M)", 14, 90);
    }
  }

  private glyph(ctx: CanvasRenderingContext2D, kind: number, cx: number, cy: number, color: string, alpha: number) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = "round";
    if (kind === 0) {
      if (this.skin === "olga") {
        drawFactCard(ctx, cx, cy, 13, 0, "!");
      } else if (this.skin === "dog") {
        drawPoop(ctx, cx, cy + 2, 14);
      } else if (this.skin === "witch") {
        ctx.fillStyle = "#ffe97a";
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 1.5;
        drawStar(ctx, cx, cy, 13, 5, 0.5);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = "#8fd6ff";
        ctx.strokeStyle = "#e9f8ff";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 15);
        ctx.quadraticCurveTo(cx + 13, cy + 2, cx, cy + 12);
        ctx.quadraticCurveTo(cx - 13, cy + 2, cx, cy - 15);
        ctx.fill();
        ctx.stroke();
      }
    } else if (kind === 1) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy + 4, 13, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy + 4, 13, Math.PI * 1.4, Math.PI * 1.85);
      ctx.stroke();
    } else if (kind === 2) {
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 4;
      for (const dx of [-7, 3]) {
        ctx.beginPath();
        ctx.moveTo(cx + dx - 3, cy - 10);
        ctx.lineTo(cx + dx + 7, cy);
        ctx.lineTo(cx + dx - 3, cy + 10);
        ctx.stroke();
      }
    } else {
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = "#ffe135";
      drawStar(ctx, cx, cy, 10, 8, 0.45);
      ctx.fill();
    }
    ctx.restore();
  }

  private renderBossBars(ctx: CanvasRenderingContext2D, bx: number, by: number, bw: number) {
    type Bar = { name: string; hp: number; lag: number; max: number; phase: number; c1: string; c2: string; low: string; edge: string };
    const bars: Bar[] = [];
    if (this.bOn) {
      const b = this.b;
      bars.push({
        name: "БАНАН · стадия спелости",
        hp: b.hp,
        lag: b.lagHp,
        max: b.maxHp,
        phase: b.phase,
        c1: "#ffe135",
        c2: "#ffb21a",
        low: "#ff6a3d",
        edge: "#2a1f00",
      });
    }
    if (this.av) {
      const a = this.av;
      bars.push({
        name: "ЖУХЛЫЙ АВОКАДО · стадия увядания",
        hp: a.hp,
        lag: a.lagHp,
        max: a.maxHp,
        phase: a.phase,
        c1: "#d9eb92",
        c2: "#8fae3c",
        low: "#a8802a",
        edge: "#1f2a0c",
      });
    }
    const two = bars.length > 1;
    const bh = two ? 16 : 22;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    bars.forEach((br, i) => {
      const yy = by + (two ? i * 30 : 0);
      const r = br.hp / br.max;
      const lag = br.lag / br.max;
      ctx.fillStyle = "rgba(0,0,0,.5)";
      ctx.beginPath();
      ctx.roundRect(bx, yy, bw, bh, bh / 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.roundRect(bx, yy, Math.max(0, bw * lag), bh, bh / 2);
      ctx.fill();
      const gg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      gg.addColorStop(0, br.c1);
      gg.addColorStop(1, r < 0.34 ? br.low : br.c2);
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.roundRect(bx, yy, Math.max(0, bw * r), bh, bh / 2);
      ctx.fill();
      ctx.strokeStyle = br.edge;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(bx, yy, bw, bh, bh / 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(0,0,0,.45)";
      ctx.lineWidth = 2;
      for (const f of [0.33, 0.66]) {
        ctx.beginPath();
        ctx.moveTo(bx + bw * f, yy + 2);
        ctx.lineTo(bx + bw * f, yy + bh - 2);
        ctx.stroke();
      }
      const label = `${br.name} ${br.phase}/3`;
      if (two) {
        ctx.font = "800 10px Rubik, system-ui, sans-serif";
        ctx.lineWidth = 3;
        ctx.lineJoin = "round";
        ctx.strokeStyle = "rgba(20,10,0,.85)";
        ctx.strokeText(label, W / 2, yy + bh / 2 + 0.5);
        ctx.fillStyle = "#fff";
        ctx.fillText(label, W / 2, yy + bh / 2 + 0.5);
      } else {
        ctx.font = "800 13px Rubik, system-ui, sans-serif";
        ctx.fillStyle = "#fff";
        ctx.fillText(label, W / 2, yy + 38);
      }
    });
  }

  private renderOverlay(ctx: CanvasRenderingContext2D) {
    if (this.state === "intro") {
      const t = this.stateT;
      if (t < 1.2) {
        const sc = 1 + Math.max(0, 0.25 - t) * 2;
        this.outlined(ctx, "ГОТОВЬСЯ!", W / 2, H / 2 - 40, 64 * sc, "#fff");
        this.outlined(
          ctx,
          this.mode === "fight"
            ? this.opp === "banana"
              ? "Победи банана: бей, уворачивайся, подставляй кожурки"
              : this.opp === "avocado"
                ? "Авокадо медленный, но бьёт больно: бегай, не стой в красных кругах"
                : "Банан и авокадо — вдвоём на тебя. Не стой в красных зонах!"
            : `Продержись ${ESCAPE_TIME} секунд — тебя не должны поймать`,
          W / 2,
          H / 2 + 10,
          20,
          "#ffe135"
        );
      } else {
        const u = (t - 1.2) / 1.3;
        const sc = 1.6 - Math.min(1, u * 4) * 0.6;
        this.outlined(ctx, this.mode === "fight" ? "ДРАКА!" : "БЕГИ!", W / 2, H / 2 - 30, 84 * sc, "#ffe135");
      }
    } else if (this.state === "won" && this.mode === "fight") {
      const sc = 1 + Math.max(0, 0.4 - this.endT) * 1.5;
      this.outlined(ctx, "К.О.!", W / 2, H / 2 - 60, 110 * sc, "#ffe135");
    } else if (this.state === "won") {
      this.outlined(ctx, "СБЕЖАЛА!", W / 2, H / 2 - 60, 96, "#5ef0c0");
    } else if (this.state === "lost") {
      this.outlined(ctx, "БАНАН ПОБЕДИЛ", W / 2, H / 2 - 60, 70, "#ff6a8a");
    }
  }
}
