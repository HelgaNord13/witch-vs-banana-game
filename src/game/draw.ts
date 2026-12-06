import type { SkinId } from "./types";
import { ARENA_H, ARENA_W } from "./types";

type Ctx = CanvasRenderingContext2D;
export const TAU = Math.PI * 2;

/* ---------------------------------- helpers --------------------------------- */

function ell(ctx: Ctx, x: number, y: number, rx: number, ry: number, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU);
}

function line(ctx: Ctx, x1: number, y1: number, x2: number, y2: number) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function drawStar(ctx: Ctx, x: number, y: number, r: number, spikes = 5, inner = 0.45, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const rr = i % 2 === 0 ? r : r * inner;
    const a = rot + (i * Math.PI) / spikes;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function drawHeart(ctx: Ctx, x: number, y: number, s: number, fill: string, stroke = "#3b0a1a") {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-14, -3, -9, -13, 0, -6);
  ctx.bezierCurveTo(9, -13, 14, -3, 0, 6);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 1.6 / Math.max(0.5, s) ;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  ctx.restore();
}

function bow(ctx: Ctx, x: number, y: number, side: number, color = "#ff3b5c") {
  ctx.fillStyle = color;
  ctx.strokeStyle = "#7a1226";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + side * 11, y - 6);
  ctx.lineTo(x + side * 10, y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - side * 3, y - 8);
  ctx.lineTo(x - side * 8, y - 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ell(ctx, x, y, 3, 3);
  ctx.fillStyle = "#ff8aa0";
  ctx.fill();
  ctx.stroke();
}

/* ----------------------------------- chars ---------------------------------- */

export interface CharPose {
  t: number;
  moving: number; // 0..1
  face: 1 | -1;
  lookX: number;
  lookY: number;
  alpha: number;
  spin: number; // slip spin (rad)
  cast: number; // 0..1 (arm raised / mouth open)
  aim: number; // angle for weapon
  swing: number; // -1 none, 0..1 progress
  dead: number; // 0..1
  wail: boolean;
  hug: boolean; // dog: hugging & licking
  open: boolean; // olga: backpack is open
  hop: number; // px lifted (dash / slip hop)
}

export function defaultChar(): CharPose {
  return {
    t: 0,
    moving: 0,
    face: 1,
    lookX: 1,
    lookY: 0,
    alpha: 1,
    spin: 0,
    cast: 0,
    aim: 0,
    swing: -1,
    dead: 0,
    wail: false,
    hug: false,
    open: false,
    hop: 0,
  };
}

function broom(ctx: Ctx, gx: number, gy: number, ang: number, len: number) {
  ctx.save();
  ctx.translate(gx, gy);
  ctx.rotate(ang);
  ctx.lineCap = "round";
  // handle
  ctx.strokeStyle = "#3a2210";
  ctx.lineWidth = 6;
  line(ctx, -len * 0.3, 0, len * 0.58, 0);
  ctx.strokeStyle = "#9a6330";
  ctx.lineWidth = 3.4;
  line(ctx, -len * 0.3, 0, len * 0.58, 0);
  // bristles
  ctx.beginPath();
  ctx.moveTo(len * 0.5, -3.5);
  ctx.lineTo(len * 1.02, -12);
  ctx.quadraticCurveTo(len * 1.12, 0, len * 1.02, 12);
  ctx.lineTo(len * 0.5, 3.5);
  ctx.closePath();
  ctx.fillStyle = "#e9bf4f";
  ctx.fill();
  ctx.strokeStyle = "#7a5a14";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.strokeStyle = "rgba(122,90,20,.7)";
  ctx.lineWidth = 1;
  for (let i = -2; i <= 2; i++) line(ctx, len * 0.6, i * 1.4, len * 1.06, i * 4.6);
  // rope
  ctx.strokeStyle = "#c0392b";
  ctx.lineWidth = 3.2;
  line(ctx, len * 0.52, -4.2, len * 0.52, 4.2);
  ctx.restore();
}

/* ---------------------------------- olga ---------------------------------- */

const OL_SKIN = "#ffe0c7";
const OL_HAIR = "#e8672a";
const OL_HAIR_D = "#b9461a";
const OL_TEAL = "#2fa38a";
const OL_TEAL_D = "#16594a";
const OL_PACK = "#202028";
const OL_PACK_L = "#4a4a58";

/** "interesting fact" speech card used as a projectile, HUD icon and held prop */
export function drawFactCard(ctx: Ctx, x: number, y: number, r: number, rot = 0, glyph = "!") {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const k = r / 12;
  ctx.scale(k, k);
  ctx.lineJoin = "round";
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#2f4a8f";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-7, 8);
  ctx.lineTo(-10, 16);
  ctx.lineTo(1, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(-14, -10, 28, 20, 6);
  ctx.fill();
  ctx.stroke();
  // hide the seam between tail and body
  ctx.fillStyle = "#fff";
  ctx.fillRect(-8, 6.5, 8, 3);
  ctx.fillStyle = "#2f6bff";
  ctx.font = "900 17px Rubik, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(glyph, 0, 1);
  ctx.fillStyle = "#ffd23f";
  ctx.strokeStyle = "#8a6200";
  ctx.lineWidth = 1.2;
  drawStar(ctx, 11, -10, 4.2, 4, 0.4);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function book(ctx: Ctx, x: number, y: number, rot: number, w: number, h: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.lineJoin = "round";
  // pages
  ctx.fillStyle = "#fff4d6";
  ctx.strokeStyle = "#8a7a56";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 2, -h / 2 + 2, w, h, 3);
  ctx.fill();
  ctx.stroke();
  // cover
  const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  g.addColorStop(0, "#a03a58");
  g.addColorStop(1, "#5e1d33");
  ctx.fillStyle = g;
  ctx.strokeStyle = "#2a0d17";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#4b1427";
  ctx.fillRect(-w / 2, -h / 2, 5, h);
  ctx.strokeStyle = "#ffd23f";
  ctx.lineWidth = 1.3;
  ctx.strokeRect(-w / 2 + 8, -h / 2 + 3.5, w - 12, h - 7);
  ctx.fillStyle = "#ffd23f";
  drawStar(ctx, 2, -1, Math.min(w, h) * 0.2, 5, 0.45);
  ctx.fill();
  // bookmark
  ctx.strokeStyle = "#ff3b5c";
  ctx.lineWidth = 2.6;
  ctx.lineCap = "round";
  line(ctx, w * 0.25, h / 2, w * 0.25, h / 2 + 5);
  ctx.restore();
}

function olgaBody(ctx: Ctx, p: CharPose) {
  const t = p.t;
  const sp = p.moving;
  const step = Math.sin(t * 14);
  const bob = Math.abs(step) * 3 * sp + Math.sin(t * 3) * 0.8;
  const l1 = step * 6 * sp;
  const l2 = -step * 6 * sp;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // legs (leggings) + sneakers
  ctx.strokeStyle = "#0c0c12";
  ctx.lineWidth = 6;
  line(ctx, -6, -16, -6 + l1, -4);
  line(ctx, 6, -16, 6 + l2, -4);
  ctx.strokeStyle = "#2b2b38";
  ctx.lineWidth = 3.6;
  line(ctx, -6, -16, -6 + l1, -4);
  line(ctx, 6, -16, 6 + l2, -4);
  for (const px of [-6 + l1, 6 + l2]) {
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = "#4a4a58";
    ctx.lineWidth = 1.5;
    ell(ctx, px + 2, -3, 6.6, 3.7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ff8a3d";
    ell(ctx, px + 6, -3.2, 2.2, 1.9);
    ctx.fill();
    ctx.strokeStyle = OL_TEAL;
    ctx.lineWidth = 1.4;
    line(ctx, px - 3.5, -0.8, px + 7.5, -0.8);
  }

  ctx.translate(0, -bob);

  // black backpack (behind the body)
  ctx.fillStyle = OL_PACK;
  ctx.strokeStyle = OL_PACK_L;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-21, -49, 42, 38, 9);
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -49, 6.5, Math.PI, 0);
  ctx.stroke();
  if (p.open) {
    ctx.fillStyle = "#ff9ab0";
    ell(ctx, 0, -49, 13, 3.4);
    ctx.fill();
    ctx.fillStyle = OL_PACK;
    ctx.strokeStyle = OL_PACK_L;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-17, -62, 34, 10, 5);
    ctx.fill();
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(255,255,255,.2)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-17, -30, 12, 14, 4);
  ctx.stroke();
  // keychain star
  ctx.strokeStyle = "#aaa";
  ctx.lineWidth = 1;
  line(ctx, -19, -24, -23, -15);
  ctx.fillStyle = "#ff8a3d";
  ctx.strokeStyle = "#a8450f";
  ctx.lineWidth = 1.2;
  drawStar(ctx, -23, -12, 3.8, 5, 0.45);
  ctx.fill();
  ctx.stroke();

  // skirt
  ctx.beginPath();
  ctx.moveTo(-11, -28);
  ctx.lineTo(-17, -14);
  ctx.quadraticCurveTo(0, -9, 17, -14);
  ctx.lineTo(11, -28);
  ctx.closePath();
  ctx.fillStyle = "#2c3e6b";
  ctx.fill();
  ctx.strokeStyle = "#141c36";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,.18)";
  ctx.lineWidth = 1.2;
  line(ctx, -5, -26, -8, -14);
  line(ctx, 5, -26, 8, -14);

  // sweater
  ctx.beginPath();
  ctx.moveTo(-9, -45);
  ctx.quadraticCurveTo(-15, -36, -12, -25);
  ctx.lineTo(12, -25);
  ctx.quadraticCurveTo(15, -36, 9, -45);
  ctx.closePath();
  const sg = ctx.createLinearGradient(-14, -45, 14, -25);
  sg.addColorStop(0, "#3fc2a5");
  sg.addColorStop(1, "#237f6b");
  ctx.fillStyle = sg;
  ctx.fill();
  ctx.strokeStyle = OL_TEAL_D;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#ff8a3d";
  ctx.strokeStyle = "#a8450f";
  ctx.lineWidth = 1;
  drawStar(ctx, 4.5, -33, 3, 5, 0.45);
  ctx.fill();
  ctx.stroke();
  // collar
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#9bb";
  ctx.lineWidth = 1.2;
  ell(ctx, 0, -45, 8.5, 3.2);
  ctx.fill();
  ctx.stroke();
  // backpack straps
  ctx.strokeStyle = OL_PACK;
  ctx.lineWidth = 4.2;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 7.5, -45);
    ctx.quadraticCurveTo(s * 11.5, -36, s * 10, -27);
    ctx.stroke();
  }
  ctx.strokeStyle = "#7a7a88";
  ctx.lineWidth = 1.6;
  line(ctx, -9.6, -37, 9.6, -37);

  // arms
  const swing = -step * 4 * sp;
  const arm = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.strokeStyle = OL_TEAL_D;
    ctx.lineWidth = 6;
    line(ctx, x1, y1, x2, y2);
    ctx.strokeStyle = OL_TEAL;
    ctx.lineWidth = 3.8;
    line(ctx, x1, y1, x2, y2);
    ctx.fillStyle = OL_SKIN;
    ctx.strokeStyle = "#7a4a2e";
    ctx.lineWidth = 1.3;
    ell(ctx, x2, y2 + 0.5, 3.3, 3.3);
    ctx.fill();
    ctx.stroke();
  };
  arm(-10, -41, -15 + swing, -27);
  const rx = 10 + 11 * p.cast + 3;
  const ry = -26 - 17 * p.cast;
  arm(10, -41, rx, ry);
  if (p.cast > 0.25) drawFactCard(ctx, rx + 4, ry - 9, 8, -0.2, "!");

  // hair behind the head
  ctx.fillStyle = OL_HAIR;
  ctx.strokeStyle = OL_HAIR_D;
  ctx.lineWidth = 1.4;
  ell(ctx, 0, -57, 16.5, 15.5);
  ctx.fill();
  ctx.stroke();

  // head
  ctx.fillStyle = OL_SKIN;
  ctx.strokeStyle = "#7a4a2e";
  ctx.lineWidth = 1.5;
  ell(ctx, 0, -56, 14.5, 14);
  ctx.fill();
  ctx.stroke();

  // bangs
  ctx.beginPath();
  ctx.moveTo(-14.5, -57);
  ctx.quadraticCurveTo(-16, -73, 0, -73);
  ctx.quadraticCurveTo(16, -73, 14.5, -57);
  ctx.quadraticCurveTo(13, -62, 9, -64);
  ctx.quadraticCurveTo(5, -61, 1, -66);
  ctx.quadraticCurveTo(-4, -60, -9, -63);
  ctx.quadraticCurveTo(-13, -62, -14.5, -57);
  ctx.closePath();
  ctx.fillStyle = OL_HAIR;
  ctx.fill();
  ctx.strokeStyle = OL_HAIR_D;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // eyes behind round glasses
  const dx = Math.max(-1, Math.min(1, p.lookX * p.face)) * 1.3;
  const dy = Math.max(-1, Math.min(1, p.lookY)) * 1;
  const ey = -53.5;
  for (const ex of [-6.2, 6.2]) {
    ctx.fillStyle = "#fff";
    ell(ctx, ex, ey, 3.6, 3.9);
    ctx.fill();
    ctx.fillStyle = "#4a8a3a";
    ell(ctx, ex + dx, ey + dy, 2.4, 2.8);
    ctx.fill();
    ctx.fillStyle = "#1a2a12";
    ell(ctx, ex + dx, ey + dy, 1.2, 1.4);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ell(ctx, ex + dx - 0.8, ey + dy - 1, 0.8, 0.8);
    ctx.fill();
  }
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = "#2a2230";
  for (const ex of [-6.2, 6.2]) {
    ctx.fillStyle = "rgba(200,230,255,.22)";
    ctx.beginPath();
    ctx.arc(ex, ey, 5.4, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,.8)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(ex, ey, 3.8, Math.PI * 1.1, Math.PI * 1.4);
    ctx.stroke();
    ctx.strokeStyle = "#2a2230";
    ctx.lineWidth = 1.8;
  }
  line(ctx, -0.9, ey - 0.4, 0.9, ey - 0.4);
  ctx.lineWidth = 1.4;
  line(ctx, -11.5, ey - 0.5, -14.2, ey - 1.8);
  line(ctx, 11.5, ey - 0.5, 14.2, ey - 1.8);
  // eyebrows (one is raised when she "knows a fact")
  ctx.strokeStyle = OL_HAIR_D;
  ctx.lineWidth = 1.6;
  const lift = p.cast > 0.25 ? 2.2 : 0;
  line(ctx, -10, -60.6, -3.6, -60.9);
  line(ctx, 3.6, -60.9 - lift, 10, -60.6 - lift * 1.6);
  // freckles + cheeks
  ctx.fillStyle = "rgba(190,100,55,.65)";
  for (const [fx, fy] of [
    [-9, -49],
    [-6.6, -48],
    [-10.6, -47.2],
    [9, -49],
    [6.6, -48],
    [10.6, -47.2],
  ]) {
    ell(ctx, fx, fy, 0.8, 0.8);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(255,120,140,.35)";
  ell(ctx, -9.6, -46.5, 3, 2);
  ctx.fill();
  ell(ctx, 9.6, -46.5, 3, 2);
  ctx.fill();
  // nose & mouth
  ctx.fillStyle = "#f2b48e";
  ell(ctx, 0, -49.6, 1.4, 1.2);
  ctx.fill();
  if (p.cast > 0.25) {
    ctx.fillStyle = "#7a1030";
    ell(ctx, 0.5, -44.4, 2.6, 2.4);
    ctx.fill();
  } else {
    ctx.strokeStyle = "#7a1030";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-3.4, -45.4);
    ctx.quadraticCurveTo(0.8, -42.4, 4.4, -46.2);
    ctx.stroke();
  }

  // bun on the top + teal scrunchie
  ctx.fillStyle = OL_HAIR;
  ctx.strokeStyle = OL_HAIR_D;
  ctx.lineWidth = 1.6;
  ell(ctx, 0, -79, 8.2, 7.4);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,175,115,.75)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, -79, 4.8, 0.3, Math.PI * 1.4);
  ctx.stroke();
  ctx.fillStyle = OL_TEAL;
  ctx.strokeStyle = OL_TEAL_D;
  ctx.lineWidth = 1.2;
  ell(ctx, 0, -72.6, 7, 2.4);
  ctx.fill();
  ctx.stroke();
}

/* ------------------------------ baby Sofia -------------------------------- */

export interface BabyPose {
  t: number;
  face: 1 | -1;
  aim: number; // direction the bottle's nipple points to
  pour: number;
  pop: number; // 0..1 scale
  hop: number;
}

export function babyTip(x: number, y: number, face: number, aim: number, s: number) {
  return { x: x + face * 10 * s + Math.cos(aim) * 23 * s, y: y - 22 * s + Math.sin(aim) * 23 * s };
}

export function drawBaby(ctx: Ctx, x: number, y: number, p: BabyPose, s = 0.95) {
  const sc = s * Math.max(0.05, p.pop);
  ctx.save();
  ctx.globalAlpha = 0.3 * Math.min(1, p.pop);
  ctx.fillStyle = "#000";
  ell(ctx, x, y + 1, 13 * sc, 4.5 * sc);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(x, y - p.hop);
  ctx.save();
  ctx.scale(p.face * sc, sc * (1 + Math.sin(p.t * 12) * 0.015));
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const SK = "#ffe6cf";
  const SO = "#7a4a2e";
  // legs + shoes
  ctx.strokeStyle = "#8a6a3a";
  ctx.lineWidth = 5.4;
  line(ctx, -4, -9, -5, -2);
  line(ctx, 4, -9, 5, -2);
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 3.4;
  line(ctx, -4, -9, -5, -2);
  line(ctx, 4, -9, 5, -2);
  ctx.fillStyle = "#ff9ab0";
  ctx.strokeStyle = "#b04a66";
  ctx.lineWidth = 1.3;
  ell(ctx, -3.5, -1.5, 4.6, 2.8);
  ctx.fill();
  ctx.stroke();
  ell(ctx, 6.5, -1.5, 4.6, 2.8);
  ctx.fill();
  ctx.stroke();
  // onesie + diaper
  ctx.fillStyle = "#ffe27a";
  ctx.strokeStyle = "#9a7a1a";
  ctx.lineWidth = 1.8;
  ell(ctx, 0, -17, 9.5, 9.5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fffdf4";
  ctx.strokeStyle = "#a9a08a";
  ell(ctx, 0, -10.5, 10.5, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ff9ab0";
  drawStar(ctx, 0, -18.5, 3.2, 5, 0.45);
  ctx.fill();
  // arms reaching for the bottle
  ctx.strokeStyle = SO;
  ctx.lineWidth = 4.6;
  line(ctx, -6, -21, 8, -22);
  ctx.strokeStyle = SK;
  ctx.lineWidth = 2.8;
  line(ctx, -6, -21, 8, -22);
  // head
  ctx.fillStyle = SK;
  ctx.strokeStyle = SO;
  ctx.lineWidth = 1.6;
  ell(ctx, 0, -33, 11, 10.5);
  ctx.fill();
  ctx.stroke();
  ell(ctx, -11, -33, 2.2, 2.6);
  ctx.fill();
  ctx.stroke();
  ell(ctx, 11, -33, 2.2, 2.6);
  ctx.fill();
  ctx.stroke();
  // ginger curl
  const curl = () => {
    ctx.beginPath();
    ctx.moveTo(-2, -43);
    ctx.quadraticCurveTo(-5, -49, 0, -48);
    ctx.quadraticCurveTo(5, -50, 3, -43);
  };
  curl();
  ctx.strokeStyle = "#b9461a";
  ctx.lineWidth = 3;
  ctx.stroke();
  curl();
  ctx.strokeStyle = "#e8672a";
  ctx.lineWidth = 1.7;
  ctx.stroke();
  // eyes, cheeks, giggle
  ctx.fillStyle = "#2a1a12";
  for (const ex of [-4.2, 4.2]) {
    ell(ctx, ex, -33, 2.3, 2.9);
    ctx.fill();
  }
  ctx.fillStyle = "#fff";
  for (const ex of [-4.2, 4.2]) {
    ell(ctx, ex + 0.8, -34.2, 0.9, 0.9);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(255,130,150,.5)";
  ell(ctx, -7, -29.5, 2.4, 1.7);
  ctx.fill();
  ell(ctx, 7, -29.5, 2.4, 1.7);
  ctx.fill();
  ctx.fillStyle = "#b3405a";
  ell(ctx, 0, -28.4, 2.6, 1.5 + Math.abs(Math.sin(p.t * 14)) * 1.3);
  ctx.fill();
  ctx.restore();

  // baby bottle (oriented in world space so the nipple points at the target)
  ctx.save();
  ctx.translate(p.face * 10 * sc, -22 * sc);
  ctx.rotate(p.aim + Math.PI / 2);
  ctx.scale(sc, sc);
  ctx.lineJoin = "round";
  ctx.fillStyle = "rgba(244,250,255,.96)";
  ctx.strokeStyle = "#6d86a8";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-5, -14, 10, 22, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.roundRect(-3.8, -9, 7.6, 15.5, 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(109,134,168,.7)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) line(ctx, 1.5, -8 + i * 4, 4.2, -8 + i * 4);
  ctx.fillStyle = "#ff9ab0";
  ctx.strokeStyle = "#b04a66";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-5.8, -17, 11.6, 4, 1.8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#9fd8ff";
  ctx.strokeStyle = "#4a8ab8";
  ctx.beginPath();
  ctx.moveTo(-3, -17);
  ctx.quadraticCurveTo(0, -27, 3, -17);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // chubby hands
  ctx.fillStyle = SK_HAND;
  ctx.strokeStyle = "#7a4a2e";
  ctx.lineWidth = 1.2;
  ell(ctx, 0, 3, 3.6, 3.4);
  ctx.fill();
  ctx.stroke();
  ell(ctx, 0, -6, 3.4, 3.2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

const SK_HAND = "#ffe6cf";

/* ----------------------------------- dog ----------------------------------- */

const DOG_OUT = "#7c6a58";
const DOG_FUR = "#fffdf8";

export function drawPoop(ctx: Ctx, x: number, y: number, r: number, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const k = r / 13;
  ctx.scale(k, k);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const g = ctx.createLinearGradient(-13, -16, 13, 14);
  g.addColorStop(0, "#b98046");
  g.addColorStop(1, "#6a4020");
  ctx.fillStyle = g;
  ctx.strokeStyle = "#3e2410";
  ctx.lineWidth = 2.2;
  ell(ctx, 0, 7, 13, 6.5);
  ctx.fill();
  ctx.stroke();
  ell(ctx, 0, -0.5, 10, 5.6);
  ctx.fill();
  ctx.stroke();
  ell(ctx, 0, -7, 6.6, 4.6);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-2.8, -10.5);
  ctx.quadraticCurveTo(0.5, -20, 4, -13.5);
  ctx.quadraticCurveTo(1, -11, -2.8, -10.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // shine
  ctx.strokeStyle = "rgba(255,235,200,.55)";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 7, 9.5, Math.PI * 0.95, Math.PI * 1.25);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -0.5, 7, Math.PI * 0.95, Math.PI * 1.3);
  ctx.stroke();
  // kawaii face
  ctx.fillStyle = "#2a1608";
  ell(ctx, -3.4, -0.5, 1.3, 1.7);
  ctx.fill();
  ell(ctx, 3.4, -0.5, 1.3, 1.7);
  ctx.fill();
  ctx.strokeStyle = "#2a1608";
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, 1.6, 2.2, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

function bone(ctx: Ctx, x: number, y: number, rot: number, len: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.lineCap = "round";
  ctx.fillStyle = "#fffaf0";
  ctx.strokeStyle = DOG_OUT;
  ctx.lineWidth = 1.8;
  for (const e of [-1, 1]) {
    for (const o of [-1, 1]) {
      ctx.beginPath();
      ctx.arc((e * len) / 2, o * 5, 5.6, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.strokeStyle = DOG_OUT;
  ctx.lineWidth = 10.5;
  line(ctx, -len / 2, 0, len / 2, 0);
  ctx.strokeStyle = "#fffaf0";
  ctx.lineWidth = 7.4;
  line(ctx, -len / 2, 0, len / 2, 0);
  ctx.fillStyle = "#fffaf0";
  for (const e of [-1, 1]) {
    for (const o of [-1, 1]) {
      ctx.beginPath();
      ctx.arc((e * len) / 2, o * 4.6, 4.4, 0, TAU);
      ctx.fill();
    }
  }
  ctx.strokeStyle = "rgba(160,140,110,.5)";
  ctx.lineWidth = 1.4;
  line(ctx, -len / 2 + 4, 2, len / 2 - 4, 2);
  ctx.restore();
}

function dogBody(ctx: Ctx, p: CharPose) {
  const t = p.t;
  const sp = p.moving;
  const step = Math.sin(t * 14);
  const bob = Math.abs(step) * 3 * sp + Math.sin(t * 3) * 0.8;
  const l1 = step * 6 * sp;
  const l2 = -step * 6 * sp;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // legs + paws
  ctx.strokeStyle = DOG_OUT;
  ctx.lineWidth = 6.2;
  line(ctx, -6, -15, -6 + l1, -4);
  line(ctx, 6, -15, 6 + l2, -4);
  ctx.strokeStyle = DOG_FUR;
  ctx.lineWidth = 4;
  line(ctx, -6, -15, -6 + l1, -4);
  line(ctx, 6, -15, 6 + l2, -4);
  ctx.fillStyle = DOG_FUR;
  ctx.strokeStyle = DOG_OUT;
  for (const px of [-6 + l1, 6 + l2]) {
    ctx.lineWidth = 1.6;
    ell(ctx, px + 2, -3, 6.6, 3.7);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 1;
    line(ctx, px + 4, -5.5, px + 4, -1.6);
    line(ctx, px + 7, -5, px + 7, -1.8);
  }

  ctx.translate(0, -bob);

  // wagging tail
  const wag = Math.sin(t * (sp > 0.3 ? 24 : 13)) * 0.5;
  ctx.save();
  ctx.translate(-11, -24);
  ctx.rotate(-0.5 + wag);
  const tail = () => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-9, -8, -3, -22);
  };
  tail();
  ctx.strokeStyle = DOG_OUT;
  ctx.lineWidth = 10;
  ctx.stroke();
  tail();
  ctx.strokeStyle = DOG_FUR;
  ctx.lineWidth = 6.6;
  ctx.stroke();
  ctx.restore();

  // body
  ctx.fillStyle = DOG_FUR;
  ctx.strokeStyle = DOG_OUT;
  ctx.lineWidth = 2;
  ell(ctx, 0, -28, 15.5, 17);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fff0da";
  ell(ctx, 0, -25, 9, 11);
  ctx.fill();
  drawHeart(ctx, 0, -25, 0.5, "#ff9ab0", "#b04a66");

  // collar with a tag
  ctx.fillStyle = "#e0344b";
  ctx.strokeStyle = "#7a1226";
  ctx.lineWidth = 1.6;
  ell(ctx, 0, -43, 10.5, 3.8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffd23f";
  ctx.strokeStyle = "#8a6200";
  ell(ctx, 0, -39.4, 3.3, 3.3);
  ctx.fill();
  ctx.stroke();

  // arms (paws)
  const swing = -step * 4 * sp;
  const arm = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.strokeStyle = DOG_OUT;
    ctx.lineWidth = 6;
    line(ctx, x1, y1, x2, y2);
    ctx.strokeStyle = DOG_FUR;
    ctx.lineWidth = 3.8;
    line(ctx, x1, y1, x2, y2);
    ctx.fillStyle = DOG_FUR;
    ctx.strokeStyle = DOG_OUT;
    ctx.lineWidth = 1.5;
    ell(ctx, x2, y2 + 0.5, 3.9, 3.7);
    ctx.fill();
    ctx.stroke();
  };
  if (p.hug) {
    const w = Math.sin(t * 20) * 1.2;
    arm(-8, -38, 22, -40 + w);
    arm(8, -36, 25, -32 - w);
  } else {
    arm(-10, -38, -15 + swing, -25);
    const rx = 10 + 11 * p.cast + 3;
    const ry = -26 - 17 * p.cast;
    arm(10, -38, rx, ry);
    if (p.cast > 0.25) drawPoop(ctx, rx + 3, ry - 6, 7, -0.4);
  }

  // floppy ginger ears (behind the head)
  const es = Math.sin(t * 10 + 1) * 0.4 * sp + Math.sin(t * 2.5) * 0.06 + (p.hug ? Math.sin(t * 24) * 0.12 : 0);
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * 12.5, -66);
    ctx.scale(-s, 1);
    ctx.rotate(es);
    ctx.beginPath();
    ctx.moveTo(3, -3);
    ctx.bezierCurveTo(-9, -8, -21, 3, -20, 20);
    ctx.bezierCurveTo(-19, 31, -7, 32, -4, 21);
    ctx.bezierCurveTo(-1, 13, 4, 5, 3, -3);
    ctx.closePath();
    const eg = ctx.createLinearGradient(-20, -6, 0, 30);
    eg.addColorStop(0, "#f5a255");
    eg.addColorStop(1, "#c8651c");
    ctx.fillStyle = eg;
    ctx.fill();
    ctx.strokeStyle = "#7a3d10";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "rgba(255,205,150,.55)";
    ell(ctx, -10, 14, 4.4, 10, 0.15);
    ctx.fill();
    ctx.restore();
  }

  // head
  ctx.fillStyle = DOG_FUR;
  ctx.strokeStyle = DOG_OUT;
  ctx.lineWidth = 2;
  ell(ctx, 0, -56, 17, 15.5);
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-4, -70.5);
  ctx.quadraticCurveTo(-3, -78, 2, -74.5);
  ctx.quadraticCurveTo(5, -79, 7, -72);
  ctx.quadraticCurveTo(3, -70, -4, -70.5);
  ctx.closePath();
  ctx.fillStyle = DOG_FUR;
  ctx.fill();
  ctx.stroke();

  // eyes
  const dx = Math.max(-1, Math.min(1, p.lookX * p.face)) * 1.4;
  const dy = Math.max(-1, Math.min(1, p.lookY)) * 1.1;
  for (const ex of [-8, 8]) {
    ctx.fillStyle = "#e8893a";
    ell(ctx, ex, -65.4, 2.4, 1.7);
    ctx.fill();
    if (p.hug) {
      ctx.strokeStyle = "#2a1a12";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(ex, -56.6, 3.4, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#241810";
      ell(ctx, ex + dx, -58 + dy, 3.7, 4.3);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ell(ctx, ex + dx + 1.2, -59.6 + dy, 1.3, 1.3);
      ctx.fill();
      ell(ctx, ex + dx - 1.2, -56.6 + dy, 0.6, 0.6);
      ctx.fill();
    }
  }
  // muzzle, nose, mouth
  ctx.fillStyle = "#fff6e8";
  ctx.strokeStyle = DOG_OUT;
  ctx.lineWidth = 1.6;
  ell(ctx, 0, -49, 9.5, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#2a1a12";
  ell(ctx, 0, -52.4, 3.9, 2.8);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.6)";
  ell(ctx, -1.2, -53.4, 1.2, 0.8);
  ctx.fill();
  ctx.strokeStyle = "#2a1a12";
  ctx.lineWidth = 1.5;
  line(ctx, 0, -49.8, 0, -47.6);
  ctx.beginPath();
  ctx.moveTo(-5.4, -47.4);
  ctx.quadraticCurveTo(-2.7, -43.6, 0, -47.4);
  ctx.quadraticCurveTo(2.7, -43.6, 5.4, -47.4);
  ctx.stroke();
  // tongue
  const lick = p.hug ? Math.sin(t * 22) : 0;
  const open = p.hug ? 1 : p.cast > 0.3 ? 0.7 : 0.35 + 0.15 * Math.sin(t * 8);
  const tx = 1.2 + lick * 2.2;
  ctx.fillStyle = "#ff8aa3";
  ctx.strokeStyle = "#a0344f";
  ctx.lineWidth = 1.3;
  ell(ctx, tx, -44.8 + open * 2.2, 2.6, 2.2 + open * 2.6);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "rgba(160,52,79,.7)";
  ctx.lineWidth = 0.9;
  line(ctx, tx, -45 + open * 1.5, tx, -42.4 + open * 3.6);
  // cheeks
  ctx.fillStyle = "rgba(255,140,150,.45)";
  ell(ctx, -12.5, -51, 3, 2);
  ctx.fill();
  ell(ctx, 12.5, -51, 3, 2);
  ctx.fill();
}

function teddy(ctx: Ctx, x: number, y: number, rot: number, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  const brown = "#b9773f";
  const dark = "#5a3216";
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = dark;
  // legs/arms
  ctx.fillStyle = brown;
  ell(ctx, -6, 14, 4.2, 5);
  ctx.fill();
  ctx.stroke();
  ell(ctx, 6, 14, 4.2, 5);
  ctx.fill();
  ctx.stroke();
  ell(ctx, -10, 3, 3.6, 6, 0.4);
  ctx.fill();
  ctx.stroke();
  ell(ctx, 10, 3, 3.6, 6, -0.4);
  ctx.fill();
  ctx.stroke();
  // body
  ell(ctx, 0, 6, 9.5, 10.5);
  ctx.fill();
  ctx.stroke();
  ell(ctx, 0, 8, 5.4, 6.4);
  ctx.fillStyle = "#e9c79c";
  ctx.fill();
  // ears
  ctx.fillStyle = brown;
  ell(ctx, -8, -15, 4, 4);
  ctx.fill();
  ctx.stroke();
  ell(ctx, 8, -15, 4, 4);
  ctx.fill();
  ctx.stroke();
  ell(ctx, -8, -15, 2, 2);
  ctx.fillStyle = "#f4a3b5";
  ctx.fill();
  ell(ctx, 8, -15, 2, 2);
  ctx.fill();
  // head
  ell(ctx, 0, -7, 9.5, 8.6);
  ctx.fillStyle = brown;
  ctx.fill();
  ctx.stroke();
  ell(ctx, 0, -4.5, 4.6, 3.4);
  ctx.fillStyle = "#e9c79c";
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 1;
  ctx.stroke();
  ell(ctx, 0, -6, 1.7, 1.2);
  ctx.fillStyle = "#2b1608";
  ctx.fill();
  ell(ctx, -4, -9.5, 1.2, 1.4);
  ctx.fill();
  ell(ctx, 4, -9.5, 1.2, 1.4);
  ctx.fill();
  // bow tie
  ctx.fillStyle = "#e0344b";
  ctx.beginPath();
  ctx.moveTo(0, 0.5);
  ctx.lineTo(-5, -2);
  ctx.lineTo(-5, 3);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 0.5);
  ctx.lineTo(5, -2);
  ctx.lineTo(5, 3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function witchBody(ctx: Ctx, p: CharPose) {
  const t = p.t;
  const sp = p.moving;
  const step = Math.sin(t * 14);
  const bob = Math.abs(step) * 3 * sp + Math.sin(t * 3) * 0.8;
  const l1 = step * 6 * sp;
  const l2 = -step * 6 * sp;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // legs
  ctx.strokeStyle = "#2a1245";
  ctx.lineWidth = 5.5;
  line(ctx, -6, -16, -6 + l1, -4);
  line(ctx, 6, -16, 6 + l2, -4);
  ctx.strokeStyle = "#7b3fc4";
  ctx.lineWidth = 3.2;
  line(ctx, -6, -16, -6 + l1, -4);
  line(ctx, 6, -16, 6 + l2, -4);
  ctx.fillStyle = "#1d0f2a";
  ctx.strokeStyle = "#0d0615";
  ctx.lineWidth = 1.4;
  ell(ctx, -6 + l1 + 2, -3, 6.5, 3.6);
  ctx.fill();
  ctx.stroke();
  ell(ctx, 6 + l2 + 2, -3, 6.5, 3.6);
  ctx.fill();
  ctx.stroke();

  ctx.translate(0, -bob);

  // hair behind
  ctx.fillStyle = "#ff8a3d";
  ctx.strokeStyle = "#a8450f";
  ctx.lineWidth = 1.4;
  ell(ctx, -13.5, -48, 7, 13, 0.12);
  ctx.fill();
  ctx.stroke();
  ell(ctx, 13.5, -48, 7, 13, -0.12);
  ctx.fill();
  ctx.stroke();

  // dress
  ctx.beginPath();
  ctx.moveTo(-9, -44);
  ctx.quadraticCurveTo(-25, -28, -20, -13);
  for (let k = 0; k < 4; k++) ctx.quadraticCurveTo(-15 + k * 10, -7, -10 + k * 10, -13);
  ctx.quadraticCurveTo(25, -28, 9, -44);
  ctx.closePath();
  const dg = ctx.createLinearGradient(-20, -44, 20, -10);
  dg.addColorStop(0, "#8a45cf");
  dg.addColorStop(1, "#52208a");
  ctx.fillStyle = dg;
  ctx.fill();
  ctx.strokeStyle = "#1f0d33";
  ctx.lineWidth = 2;
  ctx.stroke();
  // belt
  ctx.fillStyle = "#ffd23f";
  ctx.fillRect(-10.5, -40, 21, 4);
  ctx.strokeStyle = "#8a6200";
  ctx.lineWidth = 1;
  ctx.strokeRect(-10.5, -40, 21, 4);
  ctx.fillStyle = "#fff3a6";
  ctx.fillRect(-2.5, -41, 5, 6);
  // dress stars
  ctx.fillStyle = "#ffe97a";
  drawStar(ctx, -10, -27, 2.8, 4, 0.4);
  ctx.fill();
  drawStar(ctx, 8, -21, 2.4, 4, 0.4);
  ctx.fill();
  drawStar(ctx, -2, -19, 2, 4, 0.4);
  ctx.fill();

  // arms
  const swing = -step * 4 * sp;
  ctx.strokeStyle = "#1f0d33";
  ctx.lineWidth = 6;
  line(ctx, -10, -40, -15 + swing, -26);
  ctx.strokeStyle = "#6a2fa0";
  ctx.lineWidth = 3.6;
  line(ctx, -10, -40, -15 + swing, -26);
  ctx.fillStyle = "#ffd9b8";
  ell(ctx, -15 + swing, -25, 3.2, 3.2);
  ctx.fill();
  const rx = 10 + 11 * p.cast + 3;
  const ry = -26 - 17 * p.cast;
  ctx.strokeStyle = "#1f0d33";
  ctx.lineWidth = 6;
  line(ctx, 10, -40, rx, ry);
  ctx.strokeStyle = "#6a2fa0";
  ctx.lineWidth = 3.6;
  line(ctx, 10, -40, rx, ry);
  ctx.fillStyle = "#ffd9b8";
  ell(ctx, rx, ry - 1, 3.2, 3.2);
  ctx.fill();

  // head
  ctx.fillStyle = "#ffd9b8";
  ctx.strokeStyle = "#7a4a2e";
  ctx.lineWidth = 1.5;
  ell(ctx, 0, -56, 15, 14.5);
  ctx.fill();
  ctx.stroke();

  // bangs
  ctx.fillStyle = "#ff8a3d";
  ctx.beginPath();
  ctx.moveTo(-14.5, -62);
  ctx.quadraticCurveTo(-8, -50, -3, -60);
  ctx.quadraticCurveTo(2, -51, 6, -60);
  ctx.quadraticCurveTo(10, -53, 14.5, -62);
  ctx.lineTo(14.5, -70);
  ctx.lineTo(-14.5, -70);
  ctx.closePath();
  ctx.fill();

  // eyes
  const dx = Math.max(-1, Math.min(1, p.lookX * p.face)) * 1.6;
  const dy = Math.max(-1, Math.min(1, p.lookY)) * 1.2;
  ctx.fillStyle = "#fff";
  ell(ctx, -5.8, -50, 3.8, 4.6);
  ctx.fill();
  ell(ctx, 5.8, -50, 3.8, 4.6);
  ctx.fill();
  ctx.fillStyle = "#2a1245";
  ell(ctx, -5.8 + dx, -49.5 + dy, 2.6, 3.4);
  ctx.fill();
  ell(ctx, 5.8 + dx, -49.5 + dy, 2.6, 3.4);
  ctx.fill();
  ctx.fillStyle = "#7aff9e";
  ell(ctx, -5.8 + dx, -48.6 + dy, 1.4, 1.4);
  ctx.fill();
  ell(ctx, 5.8 + dx, -48.6 + dy, 1.4, 1.4);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ell(ctx, -6.6 + dx, -51 + dy, 1, 1);
  ctx.fill();
  ell(ctx, 5 + dx, -51 + dy, 1, 1);
  ctx.fill();
  // cheeks
  ctx.fillStyle = "rgba(255,105,140,.5)";
  ell(ctx, -10, -45, 3.2, 2.2);
  ctx.fill();
  ell(ctx, 10, -45, 3.2, 2.2);
  ctx.fill();
  // nose
  ctx.fillStyle = "#f2b48e";
  ell(ctx, 0, -46.2, 1.7, 1.5);
  ctx.fill();
  // mouth
  if (p.cast > 0.25) {
    ctx.fillStyle = "#7a1030";
    ell(ctx, 0, -41.8, 2.8, 2.6 + p.cast);
    ctx.fill();
  } else {
    ctx.strokeStyle = "#7a1030";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-3.6, -42.6);
    ctx.quadraticCurveTo(0.5, -39.5, 4.4, -43.2);
    ctx.stroke();
  }

  // hat
  const sw = Math.sin(t * 4.5) * 2 + step * 1.5 * sp;
  ctx.fillStyle = "#3b1a5e";
  ctx.strokeStyle = "#1f0d33";
  ctx.lineWidth = 2;
  ell(ctx, 0, -66, 26, 6.8);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-14.5, -67);
  ctx.quadraticCurveTo(-10, -90, 4, -99);
  ctx.quadraticCurveTo(12 + sw, -104, 19 + sw, -96);
  ctx.quadraticCurveTo(11 + sw * 0.5, -95, 14.5, -67);
  ctx.closePath();
  const hg = ctx.createLinearGradient(-14, -100, 14, -66);
  hg.addColorStop(0, "#6a37a0");
  hg.addColorStop(1, "#3d1a63");
  ctx.fillStyle = hg;
  ctx.fill();
  ctx.stroke();
  // band
  ctx.beginPath();
  ctx.moveTo(-14.2, -67.2);
  ctx.lineTo(14.2, -67.2);
  ctx.lineTo(12, -75);
  ctx.lineTo(-12.2, -75);
  ctx.closePath();
  ctx.fillStyle = "#ffd23f";
  ctx.fill();
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = "#8a6200";
  ctx.stroke();
  ctx.fillStyle = "#3b1a5e";
  ctx.fillRect(-4.5, -74.2, 9, 6.2);
  ctx.strokeStyle = "#ffe97a";
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-4.5, -74.2, 9, 6.2);
  ctx.fillStyle = "#ffe97a";
  drawStar(ctx, -2, -84, 2.8, 4, 0.4);
  ctx.fill();
}

function girlBody(ctx: Ctx, p: CharPose) {
  const t = p.t;
  const sp = p.moving;
  const step = Math.sin(t * 14);
  const bob = Math.abs(step) * 3 * sp + Math.sin(t * 3) * 0.8;
  const l1 = step * 6 * sp;
  const l2 = -step * 6 * sp;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // legs
  ctx.strokeStyle = "#7a4a2e";
  ctx.lineWidth = 5.4;
  line(ctx, -5, -17, -5 + l1, -5);
  line(ctx, 5, -17, 5 + l2, -5);
  ctx.strokeStyle = "#ffe0c7";
  ctx.lineWidth = 3.4;
  line(ctx, -5, -17, -5 + l1, -5);
  line(ctx, 5, -17, 5 + l2, -5);
  // socks
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 4.2;
  line(ctx, -5 + l1 * 0.6, -10, -5 + l1, -5);
  line(ctx, 5 + l2 * 0.6, -10, 5 + l2, -5);
  // shoes
  ctx.fillStyle = "#e0344b";
  ctx.strokeStyle = "#5a0f1e";
  ctx.lineWidth = 1.4;
  ell(ctx, -5 + l1 + 2, -3, 6, 3.6);
  ctx.fill();
  ctx.stroke();
  ell(ctx, 5 + l2 + 2, -3, 6, 3.6);
  ctx.fill();
  ctx.stroke();

  ctx.translate(0, -bob);

  // hair back
  ctx.fillStyle = "#4b2812";
  ctx.strokeStyle = "#2a170a";
  ctx.lineWidth = 1.2;
  ell(ctx, 0, -57, 17, 16);
  ctx.fill();
  ctx.stroke();

  // pigtails (braids)
  for (const s of [-1, 1]) {
    const ax = s * 15.5;
    const ay = -60;
    const sway =
      Math.sin(t * 9 + (s > 0 ? 0 : 1.4)) * 0.9 * sp +
      Math.sin(t * 2.2 + s) * 0.25 +
      (p.wail ? Math.sin(t * 26 + s) * 0.4 : 0);
    let px = ax;
    let py = ay;
    for (let i = 0; i < 5; i++) {
      const th = Math.PI / 2 - s * (0.62 - i * 0.1) + sway * (i + 1) * 0.12 * s;
      const nx = px + Math.cos(th) * 7;
      const ny = py + Math.sin(th) * 7;
      ctx.fillStyle = i % 2 === 0 ? "#6b3a1e" : "#8a4e27";
      ctx.strokeStyle = "#2a170a";
      ctx.lineWidth = 1.1;
      ell(ctx, (px + nx) / 2, (py + ny) / 2, 4.6 - i * 0.45, 5.6, th - Math.PI / 2);
      ctx.fill();
      ctx.stroke();
      px = nx;
      py = ny;
    }
    // tail ribbon
    bow(ctx, px, py - 1, s * 0.6, "#ffcf3b");
  }

  // dress
  ctx.beginPath();
  ctx.moveTo(-9, -44);
  ctx.lineTo(-19, -14);
  ctx.quadraticCurveTo(0, -8, 19, -14);
  ctx.lineTo(9, -44);
  ctx.closePath();
  const dg = ctx.createLinearGradient(-18, -44, 18, -12);
  dg.addColorStop(0, "#5ab7ff");
  dg.addColorStop(1, "#2f86d8");
  ctx.fillStyle = dg;
  ctx.fill();
  ctx.strokeStyle = "#143f6e";
  ctx.lineWidth = 2;
  ctx.stroke();
  // apron
  ctx.beginPath();
  ctx.moveTo(-6, -42);
  ctx.lineTo(-10, -15);
  ctx.quadraticCurveTo(0, -11, 10, -15);
  ctx.lineTo(6, -42);
  ctx.closePath();
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.strokeStyle = "#9cc7ea";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = "#ff6f91";
  drawHeart(ctx, 0, -27, 0.45, "#ff6f91", "#a0243f");

  // arms
  const swing = -step * 4 * sp;
  ctx.strokeStyle = "#7a4a2e";
  ctx.lineWidth = 5.4;
  line(ctx, -10, -40, -14 + swing, -26);
  ctx.strokeStyle = "#ffe0c7";
  ctx.lineWidth = 3.4;
  line(ctx, -10, -40, -14 + swing, -26);
  const rx = 10 + 10 * p.cast + 3;
  const ry = -26 - 14 * p.cast;
  ctx.strokeStyle = "#7a4a2e";
  ctx.lineWidth = 5.4;
  line(ctx, 10, -40, rx, ry);
  ctx.strokeStyle = "#ffe0c7";
  ctx.lineWidth = 3.4;
  line(ctx, 10, -40, rx, ry);
  // puffy sleeves
  ctx.fillStyle = "#3f9bec";
  ctx.strokeStyle = "#143f6e";
  ctx.lineWidth = 1.5;
  ell(ctx, -10.5, -40, 4.6, 4.2);
  ctx.fill();
  ctx.stroke();
  ell(ctx, 10.5, -40, 4.6, 4.2);
  ctx.fill();
  ctx.stroke();
  // collar
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#9cc7ea";
  ell(ctx, 0, -43, 9.5, 3.6);
  ctx.fill();
  ctx.stroke();

  // head
  ctx.fillStyle = "#ffe0c7";
  ctx.strokeStyle = "#7a4a2e";
  ctx.lineWidth = 1.5;
  ell(ctx, 0, -55, 15.5, 14.5);
  ctx.fill();
  ctx.stroke();

  // fringe
  ctx.beginPath();
  ctx.moveTo(-15.5, -56);
  ctx.quadraticCurveTo(-17, -77, 0, -77);
  ctx.quadraticCurveTo(17, -77, 15.5, -56);
  ctx.quadraticCurveTo(14, -62, 10, -63.5);
  ctx.quadraticCurveTo(8, -60.5, 4.5, -64.5);
  ctx.quadraticCurveTo(1, -60.5, -2.5, -65);
  ctx.quadraticCurveTo(-5, -61, -8, -64);
  ctx.quadraticCurveTo(-12, -62, -15.5, -56);
  ctx.closePath();
  ctx.fillStyle = "#6b3a1e";
  ctx.fill();
  ctx.strokeStyle = "#2a170a";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,200,140,.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -66, 10, Math.PI * 1.15, Math.PI * 1.75);
  ctx.stroke();
  // main hair bows at the top of pigtails
  bow(ctx, -15.5, -61, -1);
  bow(ctx, 15.5, -61, 1);

  // eyebrows (worried)
  ctx.strokeStyle = "#3b200f";
  ctx.lineWidth = 1.7;
  line(ctx, -10.5, -58.6, -3.4, -61.4);
  line(ctx, 3.4, -61.4, 10.5, -58.6);

  // eyes
  const dx = Math.max(-1, Math.min(1, p.lookX * p.face)) * 1.2;
  const dy = Math.max(-1, Math.min(1, p.lookY)) * 1.1;
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#3b200f";
  ctx.lineWidth = 1;
  ell(ctx, -5.8, -52, 4.6, 5.4);
  ctx.fill();
  ctx.stroke();
  ell(ctx, 5.8, -52, 4.6, 5.4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#2b78c8";
  ell(ctx, -5.8 + dx, -51.5 + dy, 3.4, 3.9);
  ctx.fill();
  ell(ctx, 5.8 + dx, -51.5 + dy, 3.4, 3.9);
  ctx.fill();
  ctx.fillStyle = "#0e2744";
  ell(ctx, -5.8 + dx, -51.3 + dy, 1.8, 2.2);
  ctx.fill();
  ell(ctx, 5.8 + dx, -51.3 + dy, 1.8, 2.2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ell(ctx, -7 + dx, -53 + dy, 1.3, 1.5);
  ctx.fill();
  ell(ctx, 4.6 + dx, -53 + dy, 1.3, 1.5);
  ctx.fill();
  // watery band
  ctx.fillStyle = "rgba(130,210,255,.75)";
  ell(ctx, -5.8, -48, 4.4, 1.7);
  ctx.fill();
  ell(ctx, 5.8, -48, 4.4, 1.7);
  ctx.fill();

  // tear streams
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(120,200,255,.85)";
  ctx.lineWidth = 2.6;
  for (const s of [-1, 1]) {
    const w = Math.sin(t * 6 + s) * 0.6;
    const len = p.wail ? 26 : 9 + Math.sin(t * 5) * 1.2;
    ctx.beginPath();
    ctx.moveTo(s * 6.5, -47);
    ctx.quadraticCurveTo(s * (9 + w), -44, s * (10.5 + w), -47 + len);
    ctx.stroke();
    // falling drops
    for (let k = 0; k < 3; k++) {
      const ph = (t * 1.5 + k / 3 + (s > 0 ? 0.17 : 0)) % 1;
      const px = s * (10 + ph * 6);
      const py = -44 + ph * 34;
      ctx.fillStyle = `rgba(143,214,255,${1 - ph})`;
      ell(ctx, px, py, 2 - ph * 0.6, 2.8 - ph * 0.6);
      ctx.fill();
    }
  }
  // cheeks
  ctx.fillStyle = "rgba(255,110,130,.5)";
  ell(ctx, -10.5, -46, 3.2, 2.2);
  ctx.fill();
  ell(ctx, 10.5, -46, 3.2, 2.2);
  ctx.fill();
  // mouth (wailing)
  const open = p.wail ? 1 : 0.35 + 0.25 * Math.sin(t * 9) + p.cast * 0.5;
  ctx.fillStyle = "#8f1d36";
  ctx.strokeStyle = "#4a0f1c";
  ctx.lineWidth = 1.2;
  ell(ctx, 0, -42.2, 3.8 + open * 1.8, 2 + open * (p.wail ? 6 : 3.4));
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ff7a8f";
  ell(ctx, 0, -40.4 + open * 1.6, 2.4 + open, 1.2 + open * 1.2);
  ctx.fill();
}

export function drawCharacter(ctx: Ctx, skin: SkinId, x: number, y: number, p: CharPose, s = 0.85) {
  // shadow
  ctx.save();
  const sh = Math.max(0.45, 1 - p.hop / 120);
  ctx.globalAlpha = 0.32 * sh * p.alpha;
  ctx.fillStyle = "#000";
  ell(ctx, x, y, 19 * s * sh, 6.5 * s * sh);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = p.alpha;
  ctx.translate(x, y - p.hop);

  // dead: lie down
  if (p.dead > 0) {
    ctx.rotate(p.dead * (Math.PI / 2) * p.face);
    ctx.translate(0, p.dead * 4);
  }
  if (p.spin !== 0) {
    ctx.translate(0, -30 * s);
    ctx.rotate(p.spin);
    ctx.translate(0, 30 * s);
  }

  ctx.save();
  ctx.scale(p.face * s, s);
  if (skin === "witch") witchBody(ctx, p);
  else if (skin === "dog") dogBody(ctx, p);
  else if (skin === "olga") olgaBody(ctx, p);
  else girlBody(ctx, p);
  ctx.restore();

  // weapon (world-space orientation)
  ctx.save();
  ctx.scale(s, s);
  const f = p.face;
  const step = Math.sin(p.t * 14);
  if (skin === "witch") {
    if (p.swing >= 0) {
      broom(ctx, 0, -30, p.aim + (p.swing - 0.5) * 2.7, 62);
    } else {
      broom(
        ctx,
        f * 18 + (f * step * 1.5 * p.moving),
        -36 - Math.abs(step) * 3 * p.moving,
        Math.PI / 2 - f * 0.22 + step * 0.06 * p.moving,
        36
      );
    }
  } else if (skin === "olga") {
    if (p.swing >= 0) {
      const a = p.aim + (p.swing - 0.5) * 2.7;
      const hx = Math.cos(a) * 24;
      const hy = -32 + Math.sin(a) * 24;
      ctx.lineCap = "round";
      ctx.strokeStyle = OL_TEAL_D;
      ctx.lineWidth = 6.4;
      line(ctx, 0, -35, hx, hy);
      ctx.strokeStyle = OL_TEAL;
      ctx.lineWidth = 4.2;
      line(ctx, 0, -35, hx, hy);
      book(ctx, hx + Math.cos(a) * 20, hy + Math.sin(a) * 20, a + Math.PI / 2, 34, 42);
    } else {
      book(ctx, f * 19, -26 - Math.abs(step) * 2 * p.moving, f * 0.3 + step * 0.05 * p.moving, 20, 26);
    }
  } else if (skin === "dog") {
    if (p.swing >= 0) {
      const a = p.aim + (p.swing - 0.5) * 2.7;
      const hx = Math.cos(a) * 26;
      const hy = -32 + Math.sin(a) * 26;
      ctx.lineCap = "round";
      ctx.strokeStyle = DOG_OUT;
      ctx.lineWidth = 6.4;
      line(ctx, 0, -34, hx, hy);
      ctx.strokeStyle = DOG_FUR;
      ctx.lineWidth = 4.2;
      line(ctx, 0, -34, hx, hy);
      bone(ctx, hx + Math.cos(a) * 22, hy + Math.sin(a) * 22, a, 46);
    } else if (!p.hug) {
      bone(ctx, f * 20, -27 - Math.abs(step) * 2 * p.moving, -Math.PI / 2 + f * 0.4 + step * 0.05 * p.moving, 34);
    }
  } else if (p.swing >= 0) {
    const a = p.aim + (p.swing - 0.5) * 2.7;
    const bx = Math.cos(a) * 46;
    const by = -32 + Math.sin(a) * 46;
    ctx.strokeStyle = "#7a4a2e";
    ctx.lineWidth = 6.4;
    ctx.lineCap = "round";
    line(ctx, 0, -34, bx, by);
    ctx.strokeStyle = "#ffe0c7";
    ctx.lineWidth = 4.2;
    line(ctx, 0, -34, bx, by);
    teddy(ctx, bx, by, a + Math.PI / 2, 1.35);
  } else {
    teddy(ctx, f * 19, -26 - Math.abs(step) * 2 * p.moving, f * 0.25 + step * 0.05 * p.moving, 0.9);
  }
  ctx.restore();

  ctx.restore();
}

/* ---------------------------------- banana ---------------------------------- */

export interface BananaPose {
  t: number;
  moving: number;
  face: 1 | -1;
  lookX: number;
  lookY: number;
  flash: number; // 0..1 white
  windup: number; // 0..1 red glow / shake
  phase: number; // 1..3
  armL: number; // 0..1 raise
  armR: number;
  mouth: number; // 0..1
  mood: "angry" | "dizzy" | "hurt" | "happy";
  lean: number;
  air: number;
  rot: number;
  spin: number;
  squash: number;
  peeled: number;
  stars: boolean;
  speed: number;
}

export function defaultBanana(): BananaPose {
  return {
    t: 0,
    moving: 0,
    face: -1,
    lookX: -1,
    lookY: 0,
    flash: 0,
    windup: 0,
    phase: 1,
    armL: 0,
    armR: 0,
    mouth: 0.25,
    mood: "angry",
    lean: 0,
    air: 0,
    rot: 0,
    spin: 0,
    squash: 0,
    peeled: 0,
    stars: false,
    speed: 1,
  };
}

function bananaPath(ctx: Ctx) {
  ctx.beginPath();
  ctx.moveTo(8, -68);
  ctx.bezierCurveTo(32, -40, 38, 25, 10, 64);
  ctx.bezierCurveTo(-30, 52, -42, -30, 8, -68);
  ctx.closePath();
}

export function drawPeel(ctx: Ctx, x: number, y: number, s: number, alpha = 1, glow = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha *= alpha;
  ctx.scale(s, s * 0.6);
  // shadow
  ctx.fillStyle = "rgba(0,0,0,.28)";
  ell(ctx, 0, 3, 22, 12);
  ctx.fill();
  if (glow > 0) {
    ctx.shadowColor = "#fff27a";
    ctx.shadowBlur = 14 * glow;
  }
  ctx.lineJoin = "round";
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * TAU) / 4 + 0.5);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(6, -6, 18, -9, 24, -2);
    ctx.bezierCurveTo(25, 6, 12, 9, 0, 3);
    ctx.closePath();
    ctx.fillStyle = "#ffdb2e";
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = "#6a4a00";
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.4)";
    ell(ctx, 14, -2.2, 6, 1.6, 0.05);
    ctx.fill();
    ctx.fillStyle = "#c79a28";
    ell(ctx, 22, 0, 2.2, 1.6);
    ctx.fill();
    ctx.restore();
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#fff3b0";
  ctx.strokeStyle = "#6a4a00";
  ell(ctx, 0, 0, 5, 4);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawMiniBanana(ctx: Ctx, x: number, y: number, r: number, rot: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, -r * 0.4, r, 0.35, Math.PI - 0.35);
  ctx.strokeStyle = "#4a3200";
  ctx.lineWidth = r * 0.78 + 3;
  ctx.stroke();
  ctx.strokeStyle = "#ffe135";
  ctx.lineWidth = r * 0.78;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,.55)";
  ctx.lineWidth = r * 0.2;
  ctx.beginPath();
  ctx.arc(0, -r * 0.4 - r * 0.15, r, 0.7, Math.PI - 0.9);
  ctx.stroke();
  ctx.fillStyle = "#6b4a1c";
  ell(ctx, Math.cos(0.35) * r, -r * 0.4 + Math.sin(0.35) * r, 2.2, 2.2);
  ctx.fill();
  ell(ctx, Math.cos(Math.PI - 0.35) * r, -r * 0.4 + Math.sin(Math.PI - 0.35) * r, 2.2, 2.2);
  ctx.fill();
  ctx.restore();
}

function spiral(ctx: Ctx, x: number, y: number, r: number, rot: number) {
  ctx.beginPath();
  for (let a = 0; a < TAU * 2.4; a += 0.3) {
    const rr = (a / (TAU * 2.4)) * r;
    const px = x + Math.cos(a + rot) * rr;
    const py = y + Math.sin(a + rot) * rr;
    if (a === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
}

export function drawBanana(ctx: Ctx, x: number, y: number, p: BananaPose, S = 0.95) {
  const t = p.t;
  // shadow
  ctx.save();
  const shK = 1 - Math.min(0.55, Math.max(0, p.air) / 300);
  ctx.globalAlpha = 0.33 * shK;
  ctx.fillStyle = "#000";
  ell(ctx, x, y + 2, 38 * S * shK, 11 * S * shK);
  ctx.fill();
  ctx.restore();

  const sx = 1 + p.squash * 0.35;
  const sy = 1 - p.squash * 0.35;

  ctx.save();
  ctx.translate(x, y - p.air);
  ctx.scale(p.face * S * sx, S * sy);
  ctx.translate(0, -88);
  ctx.rotate(p.rot + p.spin);
  if (p.windup > 0) ctx.translate(Math.sin(t * 70) * 2.2 * p.windup, 0);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const mv = p.moving;
  const step = Math.sin(t * 10 * p.speed) * mv;
  const lift = Math.max(0, Math.sin(t * 10 * p.speed)) * mv * 6;
  const lift2 = Math.max(0, -Math.sin(t * 10 * p.speed)) * mv * 6;

  // legs
  const footL = { x: -12 + step * 9, y: 84 - lift };
  const footR = { x: 12 - step * 9, y: 84 - lift2 };
  ctx.strokeStyle = "#2a1f00";
  ctx.lineWidth = 5;
  line(ctx, -8, 56, footL.x, footL.y - 4);
  line(ctx, 11, 58, footR.x, footR.y - 4);
  for (const f of [footL, footR]) {
    ctx.fillStyle = "#e63946";
    ctx.strokeStyle = "#2a0a0e";
    ctx.lineWidth = 2;
    ell(ctx, f.x + 3, f.y + 1, 12, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ell(ctx, f.x + 10, f.y + 1, 5.5, 4.6);
    ctx.fill();
    ctx.fillStyle = "#e63946";
    line(ctx, f.x - 6, f.y - 1, f.x + 6, f.y - 1);
  }

  // lean around hips
  ctx.translate(0, 58);
  ctx.rotate(p.lean + Math.sin(t * 10 * p.speed) * 0.07 * mv);
  ctx.translate(0, -58 + Math.sin(t * 20 * p.speed) * 1.6 * mv);

  // body
  bananaPath(ctx);
  if (p.windup > 0) {
    ctx.shadowColor = "#ff2a2a";
    ctx.shadowBlur = 26 * p.windup;
  }
  if (p.peeled > 0) {
    ctx.fillStyle = "#fff1b0";
  } else if (p.flash > 0) {
    ctx.fillStyle = "#ffffff";
  } else {
    const g = ctx.createLinearGradient(-34, 0, 34, 0);
    if (p.phase >= 3) {
      g.addColorStop(0, "#ffd43a");
      g.addColorStop(0.5, "#ffe84d");
      g.addColorStop(1, "#f3a712");
    } else {
      g.addColorStop(0, "#ffe94d");
      g.addColorStop(0.55, "#ffe135");
      g.addColorStop(1, "#f2bd0f");
    }
    ctx.fillStyle = g;
  }
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.save();
  bananaPath(ctx);
  ctx.clip();
  if (p.peeled <= 0 && p.flash <= 0) {
    ctx.strokeStyle = "rgba(255,255,255,.5)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(20, -50);
    ctx.bezierCurveTo(30, -20, 29, 20, 12, 52);
    ctx.stroke();
    ctx.strokeStyle = "rgba(170,110,0,.35)";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-22, -40);
    ctx.bezierCurveTo(-32, -10, -30, 25, -8, 54);
    ctx.stroke();
    // ridges
    ctx.strokeStyle = "rgba(160,100,0,.28)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4, -64);
    ctx.bezierCurveTo(8, -30, 8, 20, 0, 58);
    ctx.stroke();
    // freckles
    ctx.fillStyle = p.phase >= 3 ? "rgba(110,60,10,.7)" : "rgba(120,70,10,.55)";
    const spots: Array<[number, number, number]> = [
      [-14, 30, 3],
      [12, 26, 2.4],
      [-6, 44, 2],
      [17, -42, 2.2],
      [-22, -28, 2.6],
      [6, 50, 2],
      [-20, 8, 2.4],
      [20, 4, 2.2],
    ];
    const n = p.phase === 1 ? 0 : p.phase === 2 ? 5 : spots.length;
    for (let i = 0; i < n; i++) {
      ell(ctx, spots[i][0], spots[i][1], spots[i][2], spots[i][2] * 0.75);
      ctx.fill();
    }
  }
  if (p.windup > 0) {
    ctx.fillStyle = `rgba(255,40,20,${0.35 * p.windup})`;
    ctx.fillRect(-60, -90, 120, 170);
  } else if (p.phase >= 3) {
    ctx.fillStyle = "rgba(255,90,20,.12)";
    ctx.fillRect(-60, -90, 120, 170);
  }
  ctx.restore();

  ctx.strokeStyle = "#4a3200";
  ctx.lineWidth = 3.6;
  bananaPath(ctx);
  ctx.stroke();

  // stem & tip
  ctx.beginPath();
  ctx.moveTo(3, -66);
  ctx.lineTo(4, -80);
  ctx.lineTo(14, -79);
  ctx.lineTo(12, -64);
  ctx.closePath();
  ctx.fillStyle = "#7a5a1e";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.stroke();
  ell(ctx, 10, 64, 4.2, 3.6);
  ctx.fillStyle = "#3b2a10";
  ctx.fill();

  // peeled strips (death)
  if (p.peeled > 0) {
    drawPeel(ctx, 0, 70, 2.2, 1);
  }

  // face
  const lx = Math.max(-1, Math.min(1, p.lookX * p.face)) * 3.2;
  const ly = Math.max(-1, Math.min(1, p.lookY)) * 3;
  const ey = -14;
  if (p.mood === "dizzy") {
    ctx.strokeStyle = "#2a1f00";
    ctx.lineWidth = 2.2;
    ctx.fillStyle = "#fff";
    for (const ex of [-10, 9]) {
      ell(ctx, ex, ey, 8, 9);
      ctx.fill();
      ctx.stroke();
      spiral(ctx, ex, ey, 6.5, t * 8 * (ex < 0 ? 1 : -1));
    }
  } else if (p.mood === "hurt") {
    ctx.strokeStyle = "#2a1f00";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-17, ey - 6);
    ctx.lineTo(-5, ey);
    ctx.lineTo(-17, ey + 6);
    ctx.moveTo(16, ey - 6);
    ctx.lineTo(4, ey);
    ctx.lineTo(16, ey + 6);
    ctx.stroke();
  } else {
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = "#2a1f00";
    ctx.lineWidth = 2.2;
    for (const ex of [-10, 9]) {
      ell(ctx, ex, ey, 7.6, 9);
      ctx.fill();
      ctx.stroke();
    }
    const redEyes = p.phase >= 3 || p.windup > 0.3;
    for (const ex of [-10, 9]) {
      ctx.fillStyle = redEyes ? "#d90f0f" : "#2a1f00";
      ell(ctx, ex + lx, ey + 1 + ly, 3.4, 4.2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ell(ctx, ex + lx - 1.2, ey - 0.8 + ly, 1.1, 1.3);
      ctx.fill();
    }
    // angry brows (lids)
    ctx.strokeStyle = "#2a1f00";
    ctx.lineWidth = 5;
    const brow = p.mood === "happy" ? -4 : 0;
    line(ctx, -21, ey - 12 + brow, -3, ey - 3);
    line(ctx, 21, ey - 12 + brow, 3, ey - 3);
  }

  // mouth
  const mo = p.mood === "dizzy" ? 0.35 : p.mood === "hurt" ? 0.9 : p.mouth;
  const my = 13;
  const mry = 3.5 + mo * 10;
  const mrx = 11 + mo * 3;
  ctx.save();
  ell(ctx, 0, my, mrx, mry);
  ctx.fillStyle = "#4d0b12";
  ctx.fill();
  ctx.clip();
  // teeth
  if (p.mood !== "dizzy") {
    ctx.fillStyle = "#fff";
    ctx.fillRect(-mrx, my - mry, mrx * 2, 5.5);
    ctx.strokeStyle = "#4d0b12";
    ctx.lineWidth = 1;
    for (let i = -3; i <= 3; i++) line(ctx, i * 3.6, my - mry, i * 3.6, my - mry + 5.5);
  }
  ctx.fillStyle = "#ff6f8a";
  ell(ctx, 0, my + mry * 0.85, mrx * 0.6, mry * 0.55);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "#2a1f00";
  ctx.lineWidth = 2.4;
  ell(ctx, 0, my, mrx, mry);
  ctx.stroke();
  if (p.mood === "dizzy") {
    // tongue out
    ctx.fillStyle = "#ff6f8a";
    ctx.strokeStyle = "#2a1f00";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(2, my + 2);
    ctx.quadraticCurveTo(10, my + 18 + Math.sin(t * 6) * 2, 4, my + 20);
    ctx.quadraticCurveTo(-2, my + 18, -1, my + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // arms
  const swing = step * 7;
  const arm = (side: number, raise: number) => {
    const shx = side * 25;
    const shy = -2;
    const downX = side * (42 + (side < 0 ? swing : -swing) * 0.5);
    const downY = 24 + (side < 0 ? -swing : swing) * 0.5;
    const upX = side * 46;
    const upY = -62 + Math.sin(t * 18) * 3 * raise;
    const hx = downX + (upX - downX) * raise;
    const hy = downY + (upY - downY) * raise;
    ctx.strokeStyle = "#2a1f00";
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.moveTo(shx, shy);
    ctx.quadraticCurveTo(shx + side * 18, shy + 14 * (1 - raise) - 4 * raise, hx, hy);
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.lineWidth = 2;
    ell(ctx, hx, hy, 8, 7.5);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,.3)";
    ctx.lineWidth = 1.2;
    line(ctx, hx - 3, hy - 3, hx - 3, hy + 1);
    line(ctx, hx + 1, hy - 4, hx + 1, hy);
  };
  arm(-1, p.armL);
  arm(1, p.armR);

  // dizzy stars
  if (p.stars) {
    for (let i = 0; i < 3; i++) {
      const a = t * 4 + (i * TAU) / 3;
      const px = Math.cos(a) * 26;
      const py = -92 + Math.sin(a) * 7;
      ctx.fillStyle = i % 2 ? "#fff6a0" : "#ffd23f";
      ctx.strokeStyle = "#8a6200";
      ctx.lineWidth = 1.4;
      drawStar(ctx, px, py, 8, 5, 0.45, t * 3 + i);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

/* ---------------------------------- bubbles --------------------------------- */

export function drawBubble(ctx: Ctx, text: string, x: number, y: number, alpha: number) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = "700 15px Rubik, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const w = ctx.measureText(text).width + 24;
  const h = 30;
  const bx = Math.max(8 + w / 2, Math.min(ARENA_W - 8 - w / 2, x));
  const by = Math.max(142, y);
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#2a1f00";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(bx - w / 2, by - h - 10, w, h, 12);
  ctx.fill();
  ctx.stroke();
  // tail
  const tx = Math.max(bx - w / 2 + 16, Math.min(bx + w / 2 - 16, x));
  ctx.beginPath();
  ctx.moveTo(tx - 7, by - 10.5);
  ctx.lineTo(x > tx + 1 ? tx + 2 : tx, by);
  ctx.lineTo(tx + 7, by - 10.5);
  ctx.closePath();
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.strokeStyle = "#2a1f00";
  ctx.beginPath();
  ctx.moveTo(tx - 7, by - 10);
  ctx.lineTo(x > tx + 1 ? tx + 2 : tx, by);
  ctx.lineTo(tx + 7, by - 10);
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.fillRect(tx - 6, by - 12, 12, 3);
  ctx.fillStyle = "#2a1f00";
  ctx.fillText(text, bx, by - h / 2 - 10);
  ctx.restore();
}

/* -------------------------------- background -------------------------------- */

function mulberry(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mushroom(ctx: Ctx, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = "rgba(0,0,0,.25)";
  ell(ctx, 0, 2, 14, 4);
  ctx.fill();
  ctx.fillStyle = "#f3e9d2";
  ctx.strokeStyle = "#3b2a1a";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-5, -14, 10, 16, 4);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-15, -12);
  ctx.quadraticCurveTo(0, -36, 15, -12);
  ctx.quadraticCurveTo(0, -8, -15, -12);
  ctx.closePath();
  ctx.fillStyle = "#e5384f";
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ell(ctx, -5, -19, 2.6, 2.2);
  ctx.fill();
  ell(ctx, 4, -23, 2.2, 1.8);
  ctx.fill();
  ell(ctx, 8, -16, 2, 1.7);
  ctx.fill();
  ctx.restore();
}

function pumpkin(ctx: Ctx, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = "rgba(0,0,0,.25)";
  ell(ctx, 0, 3, 17, 5);
  ctx.fill();
  ctx.strokeStyle = "#5a2a05";
  ctx.lineWidth = 1.6;
  ctx.fillStyle = "#ff8a1f";
  for (const dx of [-7, 7]) {
    ell(ctx, dx, -8, 8, 10);
    ctx.fill();
    ctx.stroke();
  }
  ell(ctx, 0, -8, 8, 11);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#3a6b1f";
  ctx.fillRect(-2, -22, 4, 6);
  ctx.fillStyle = "#2a1205";
  ctx.beginPath();
  ctx.moveTo(-6, -11);
  ctx.lineTo(-2, -11);
  ctx.lineTo(-4, -7);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(6, -11);
  ctx.lineTo(2, -11);
  ctx.lineTo(4, -7);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-6, -4);
  ctx.quadraticCurveTo(0, 1, 6, -4);
  ctx.lineTo(4, -5);
  ctx.quadraticCurveTo(0, -2, -4, -5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function createBackground(): HTMLCanvasElement {
  const K = 2;
  const c = document.createElement("canvas");
  c.width = ARENA_W * K;
  c.height = ARENA_H * K;
  const ctx = c.getContext("2d")!;
  ctx.scale(K, K);
  const rnd = mulberry(7);
  const W = ARENA_W;
  const H = ARENA_H;
  const horizon = 118;

  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, horizon + 20);
  sky.addColorStop(0, "#1b1033");
  sky.addColorStop(1, "#4a2a7a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, horizon + 20);
  // stars
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.3 + rnd() * 0.6})`;
    ell(ctx, rnd() * W, rnd() * 70, 0.8 + rnd() * 1.1, 0.8 + rnd() * 1.1);
    ctx.fill();
  }
  // moon
  ctx.fillStyle = "#fff6c9";
  ell(ctx, 840, 52, 26, 26);
  ctx.fill();
  ctx.fillStyle = "#4a2a7a";
  ell(ctx, 852, 46, 22, 22);
  ctx.fill();
  const mg = ctx.createRadialGradient(840, 52, 20, 840, 52, 80);
  mg.addColorStop(0, "rgba(255,246,201,.25)");
  mg.addColorStop(1, "rgba(255,246,201,0)");
  ctx.fillStyle = mg;
  ctx.fillRect(760, 0, 160, 130);

  // tree silhouettes
  ctx.fillStyle = "#1a1038";
  for (let i = 0; i < 16; i++) {
    const tx = i * 68 + rnd() * 20;
    const th = 50 + rnd() * 40;
    ctx.beginPath();
    ctx.moveTo(tx - 28, horizon + 10);
    ctx.lineTo(tx, horizon - th);
    ctx.lineTo(tx + 28, horizon + 10);
    ctx.closePath();
    ctx.fill();
  }

  // hedge
  const hedge = ctx.createLinearGradient(0, horizon - 14, 0, horizon + 22);
  hedge.addColorStop(0, "#2e7d4f");
  hedge.addColorStop(1, "#1d5436");
  ctx.fillStyle = hedge;
  ctx.beginPath();
  ctx.moveTo(0, horizon + 22);
  for (let x = 0; x <= W; x += 26) {
    ctx.quadraticCurveTo(x + 13, horizon - 22 - rnd() * 6, x + 26, horizon - 4);
  }
  ctx.lineTo(W, horizon + 22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#143d27";
  ctx.lineWidth = 2;
  ctx.stroke();

  // ground
  const tile = 62;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, horizon + 10, W, H - horizon - 10);
  ctx.clip();
  for (let y = 0; y * tile < H; y++) {
    for (let x = 0; x * tile < W; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? "#33725c" : "#3a8267";
      ctx.fillRect(x * tile, horizon + 10 + y * tile, tile, tile);
    }
  }
  // grass tufts
  ctx.strokeStyle = "rgba(180,255,200,.22)";
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  for (let i = 0; i < 260; i++) {
    const gx = rnd() * W;
    const gy = horizon + 20 + rnd() * (H - horizon - 20);
    ctx.beginPath();
    ctx.moveTo(gx - 3, gy);
    ctx.lineTo(gx - 4, gy - 6);
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx, gy - 8);
    ctx.moveTo(gx + 3, gy);
    ctx.lineTo(gx + 4, gy - 6);
    ctx.stroke();
  }
  // vignette
  const vg = ctx.createRadialGradient(W / 2, H * 0.62, 200, W / 2, H * 0.62, 640);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(10,0,30,.5)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // magic circle
  const cx = W / 2;
  const cy = (horizon + H) / 2 + 24;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, 0.55);
  ctx.strokeStyle = "rgba(210,170,255,.32)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 210, 0, TAU);
  ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 190, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * 2 * TAU) / 5;
    const px = Math.cos(a) * 190;
    const py = Math.sin(a) * 190;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = "rgba(255,225,53,.28)";
  for (let i = 0; i < 10; i++) {
    const a = (i * TAU) / 10;
    drawStar(ctx, Math.cos(a) * 200, Math.sin(a) * 200, 6, 4, 0.4);
    ctx.fill();
  }
  ctx.restore();

  // border curb
  ctx.strokeStyle = "#17102e";
  ctx.lineWidth = 10;
  ctx.strokeRect(5, horizon + 14, W - 10, H - horizon - 19);
  ctx.strokeStyle = "#7a63a8";
  ctx.lineWidth = 3;
  ctx.setLineDash([22, 10]);
  ctx.strokeRect(5, horizon + 14, W - 10, H - horizon - 19);
  ctx.setLineDash([]);

  // lanterns on hedge
  for (let i = 0; i < 6; i++) {
    const lx = 80 + i * 168;
    const lg = ctx.createRadialGradient(lx, horizon + 10, 2, lx, horizon + 10, 60);
    lg.addColorStop(0, "rgba(255,200,90,.5)");
    lg.addColorStop(1, "rgba(255,200,90,0)");
    ctx.fillStyle = lg;
    ctx.fillRect(lx - 60, horizon - 50, 120, 120);
    ctx.fillStyle = "#3b2a1a";
    ctx.fillRect(lx - 1.5, horizon - 14, 3, 12);
    ctx.fillStyle = "#ffcf5a";
    ctx.strokeStyle = "#5a3a10";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(lx - 7, horizon - 6, 14, 18, 4);
    ctx.fill();
    ctx.stroke();
  }

  // decorations in the corners
  mushroom(ctx, 38, horizon + 70, 1.1);
  mushroom(ctx, 64, horizon + 58, 0.7);
  pumpkin(ctx, W - 44, horizon + 78, 1.1);
  mushroom(ctx, W - 80, horizon + 64, 0.8);
  pumpkin(ctx, 46, H - 40, 1);
  mushroom(ctx, W - 40, H - 44, 1.1);
  mushroom(ctx, W - 70, H - 32, 0.6);

  return c;
}
