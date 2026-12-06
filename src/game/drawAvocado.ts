import { TAU, drawStar } from "./draw";

type Ctx = CanvasRenderingContext2D;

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

/* ---------------------------------- pit ---------------------------------- */

export function pitBall(ctx: Ctx, x: number, y: number, r: number, glow = 0) {
  ctx.save();
  if (glow > 0) {
    ctx.shadowColor = "#ff6a2a";
    ctx.shadowBlur = 34 * glow;
  }
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, "#c98f52");
  g.addColorStop(0.6, "#85521f");
  g.addColorStop(1, "#4a2a10");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.shadowBlur = 0;
  if (glow > 0) {
    ctx.fillStyle = `rgba(255,70,20,${0.38 * glow})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = `rgba(255,170,60,${0.9 * glow})`;
    ctx.lineWidth = Math.max(1.5, r * 0.07);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - r * 0.2, y - r * 0.8);
    ctx.lineTo(x - r * 0.05, y - r * 0.35);
    ctx.lineTo(x - r * 0.35, y - r * 0.05);
    ctx.lineTo(x - r * 0.1, y + r * 0.4);
    ctx.moveTo(x + r * 0.4, y - r * 0.5);
    ctx.lineTo(x + r * 0.15, y - r * 0.1);
    ctx.lineTo(x + r * 0.45, y + r * 0.2);
    ctx.stroke();
  }
  ctx.lineWidth = Math.max(2, r * 0.1);
  ctx.strokeStyle = "#2e1808";
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,230,190,.45)";
  ell(ctx, x - r * 0.35, y - r * 0.42, r * 0.3, r * 0.17, -0.6);
  ctx.fill();
  ctx.restore();
}

/* ------------------------------- soft chunk ------------------------------- */

export function drawAvoChunk(ctx: Ctx, x: number, y: number, r: number, rot: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const n = 8;
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const rr = r * (0.82 + 0.22 * Math.sin(i * 2.7 + 1));
    pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
  }
  ctx.beginPath();
  const mid = (a: [number, number], b: [number, number]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(pts[n - 1], pts[0]);
  ctx.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) {
    const m = mid(pts[i], pts[(i + 1) % n]);
    ctx.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]);
  }
  ctx.closePath();
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r * 1.1);
  g.addColorStop(0, "#d9eb92");
  g.addColorStop(0.6, "#a3bf58");
  g.addColorStop(1, "#6f8a34");
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = "#3f5220";
  ctx.stroke();
  ctx.fillStyle = "rgba(120,100,30,.6)";
  ell(ctx, r * 0.3, r * 0.25, r * 0.22, r * 0.16);
  ctx.fill();
  ell(ctx, -r * 0.35, r * 0.35, r * 0.12, r * 0.1);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,230,.6)";
  ell(ctx, -r * 0.3, -r * 0.35, r * 0.26, r * 0.14, -0.6);
  ctx.fill();
  ctx.restore();
}

/* --------------------------------- avocado -------------------------------- */

export interface AvocadoPose {
  t: number;
  moving: number;
  face: 1 | -1;
  lookX: number;
  lookY: number;
  flash: number;
  windup: number; // 0..1 glow / shake
  phase: number;
  peel: number; // peel angle (rad, local space)
  peelBend: number;
  armL: number; // 0..1 raise
  armR: number;
  mouth: number; // 0..1
  mood: "grumpy" | "tired" | "hurt" | "dizzy";
  lean: number;
  air: number;
  rot: number;
  spin: number;
  squash: number;
  stars: boolean;
  speed: number;
  pit: 0 | 1 | 2; // 0 in belly, 1 above head, 2 away (hole)
  pitScale: number;
  pitGlow: number;
}

export function defaultAvocado(): AvocadoPose {
  return {
    t: 0,
    moving: 0,
    face: -1,
    lookX: -1,
    lookY: 0,
    flash: 0,
    windup: 0,
    phase: 1,
    peel: Math.PI / 2 - 0.2,
    peelBend: 10,
    armL: 0,
    armR: 0,
    mouth: 0,
    mood: "grumpy",
    lean: 0,
    air: 0,
    rot: 0,
    spin: 0,
    squash: 0,
    stars: false,
    speed: 1,
    pit: 0,
    pitScale: 1,
    pitGlow: 0,
  };
}

function pearPath(ctx: Ctx) {
  ctx.beginPath();
  ctx.moveTo(0, -66);
  ctx.bezierCurveTo(16, -66, 22, -44, 28, -20);
  ctx.bezierCurveTo(46, 0, 52, 30, 36, 50);
  ctx.bezierCurveTo(24, 62, -24, 62, -36, 50);
  ctx.bezierCurveTo(-52, 30, -46, 0, -28, -20);
  ctx.bezierCurveTo(-22, -44, -16, -66, 0, -66);
  ctx.closePath();
}

function peelStrip(ctx: Ctx, x: number, y: number, ang: number, bend: number) {
  const L = 74;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.lineCap = "round";
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(L * 0.5, bend, L, bend * 0.5 + 4);
  };
  path();
  ctx.strokeStyle = "#222a0e";
  ctx.lineWidth = 17;
  ctx.stroke();
  path();
  ctx.strokeStyle = "#4c6526";
  ctx.lineWidth = 12;
  ctx.stroke();
  path();
  ctx.strokeStyle = "#93a64c";
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.fillStyle = "rgba(20,30,8,.55)";
  for (let i = 0; i < 5; i++) {
    const t = (i + 0.6) / 5;
    const px = 2 * (1 - t) * t * L * 0.5 + t * t * L;
    const py = 2 * (1 - t) * t * bend + t * t * (bend * 0.5 + 4);
    ell(ctx, px, py + 3, 1.8, 1.4);
    ctx.fill();
  }
  ctx.restore();
}

export function drawAvocado(ctx: Ctx, x: number, y: number, p: AvocadoPose, S = 0.95) {
  const t = p.t;
  // shadow
  ctx.save();
  const shK = 1 - Math.min(0.55, Math.max(0, p.air) / 300);
  ctx.globalAlpha = 0.33 * shK;
  ctx.fillStyle = "#000";
  ell(ctx, x, y + 2, 46 * S * shK, 12 * S * shK);
  ctx.fill();
  ctx.restore();

  const sx = 1 + p.squash * 0.35;
  const sy = 1 - p.squash * 0.35;

  ctx.save();
  ctx.translate(x, y - p.air);
  ctx.scale(p.face * S * sx, S * sy);
  ctx.translate(0, -88);
  ctx.rotate(p.rot + p.spin);
  if (p.windup > 0) ctx.translate(Math.sin(t * 60) * 1.8 * p.windup, 0);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const mv = p.moving;
  const ph = t * 6 * p.speed;
  const step = Math.sin(ph) * mv;
  const lift = Math.max(0, Math.sin(ph)) * mv * 5;
  const lift2 = Math.max(0, -Math.sin(ph)) * mv * 5;

  // legs
  const footL = { x: -17 + step * 7, y: 84 - lift };
  const footR = { x: 17 - step * 7, y: 84 - lift2 };
  ctx.strokeStyle = "#222a0e";
  ctx.lineWidth = 7;
  line(ctx, -14, 52, footL.x, footL.y - 4);
  line(ctx, 14, 52, footR.x, footR.y - 4);
  ctx.strokeStyle = "#4a5e26";
  ctx.lineWidth = 3.6;
  line(ctx, -14, 52, footL.x, footL.y - 4);
  line(ctx, 14, 52, footR.x, footR.y - 4);
  for (const f of [footL, footR]) {
    ctx.fillStyle = "#7a5a34";
    ctx.strokeStyle = "#2a1c0c";
    ctx.lineWidth = 2;
    ell(ctx, f.x + 3, f.y + 1, 14, 6.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#a07a4a";
    ell(ctx, f.x + 8, f.y - 1, 6, 3);
    ctx.fill();
  }

  // lean around hips
  ctx.translate(0, 56);
  ctx.rotate(p.lean + Math.sin(ph) * 0.04 * mv);
  ctx.translate(0, -56 + Math.sin(ph * 2) * 1.2 * mv);

  // wilted stem + leaf (behind the pit)
  const sway = Math.sin(t * 1.6) * 3;
  ctx.strokeStyle = "#3b2a10";
  ctx.lineWidth = 8;
  line(ctx, 0, -62, 2, -76);
  ctx.strokeStyle = "#7a5a26";
  ctx.lineWidth = 4.5;
  line(ctx, 0, -62, 2, -76);
  ctx.beginPath();
  ctx.moveTo(3, -75);
  ctx.bezierCurveTo(20, -90, 42, -80, 46, -54 + sway);
  ctx.bezierCurveTo(32, -72, 16, -68, 3, -75);
  ctx.closePath();
  ctx.fillStyle = "#8f7d2e";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#4a3d12";
  ctx.stroke();
  ctx.strokeStyle = "rgba(60,45,10,.7)";
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(5, -75);
  ctx.quadraticCurveTo(26, -76, 42, -58 + sway);
  ctx.stroke();

  // body (skin)
  pearPath(ctx);
  if (p.windup > 0) {
    ctx.shadowColor = p.pitGlow > 0 ? "#ff6a2a" : "#c8d65a";
    ctx.shadowBlur = 24 * p.windup;
  }
  if (p.flash > 0) {
    ctx.fillStyle = "#ffffff";
  } else {
    const g = ctx.createLinearGradient(-48, 0, 48, 0);
    g.addColorStop(0, "#5a6d31");
    g.addColorStop(0.5, "#3f5024");
    g.addColorStop(1, "#2f3c1a");
    ctx.fillStyle = g;
  }
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.save();
  pearPath(ctx);
  ctx.clip();
  if (p.flash <= 0) {
    // withered brown blotches + pebbled skin
    ctx.fillStyle = "rgba(110,78,30,.5)";
    const blots: Array<[number, number, number, number]> = [
      [-34, 20, 12, 18],
      [30, 38, 14, 10],
      [-20, 52, 14, 8],
      [38, -4, 8, 14],
      [-26, -34, 7, 10],
    ];
    for (const b of blots) {
      ell(ctx, b[0], b[1], b[2], b[3], 0.4);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(20,28,8,.4)";
    for (let i = 0; i < 26; i++) {
      const a = i * 2.399;
      const rr = 18 + ((i * 37) % 40);
      ell(ctx, Math.cos(a) * rr * 0.9, Math.sin(a) * rr * 1.05 + 8, 1.6, 1.3);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(255,255,220,.1)";
    ell(ctx, -30, 10, 5, 22, 0.15);
    ctx.fill();
  }
  if (p.windup > 0 && p.pitGlow > 0) {
    ctx.fillStyle = `rgba(255,70,20,${0.26 * p.windup})`;
    ctx.fillRect(-70, -90, 140, 170);
  }
  ctx.restore();

  ctx.strokeStyle = "#232b10";
  ctx.lineWidth = 3.6;
  pearPath(ctx);
  ctx.stroke();

  // flesh (inset)
  ctx.save();
  ctx.translate(0, 5);
  ctx.scale(0.8, 0.83);
  pearPath(ctx);
  if (p.flash > 0) {
    ctx.fillStyle = "#fff";
  } else {
    const fg = ctx.createRadialGradient(0, -8, 4, 0, -4, 70);
    fg.addColorStop(0, "#e2e59c");
    fg.addColorStop(0.55, "#bfc470");
    fg.addColorStop(0.9, "#908b40");
    fg.addColorStop(1, "#76662c");
    ctx.fillStyle = fg;
  }
  ctx.fill();
  if (p.flash <= 0) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "rgba(105,70,25,.45)";
    ell(ctx, -22, 8, 6, 5);
    ctx.fill();
    ell(ctx, 24, -26, 5, 4);
    ctx.fill();
    ell(ctx, 8, 46, 7, 4);
    ctx.fill();
    ell(ctx, -8, -44, 4, 3);
    ctx.fill();
    ell(ctx, 30, 20, 4, 6);
    ctx.fill();
    ctx.restore();
  }
  ctx.lineWidth = 3.6;
  ctx.strokeStyle = "#5b5a1f";
  pearPath(ctx);
  ctx.stroke();
  ctx.restore();

  // pit or hole
  const pitY = 28;
  if (p.pit === 0) {
    ctx.fillStyle = "rgba(90,80,30,.5)";
    ell(ctx, 0, pitY + 2, 22, 21);
    ctx.fill();
    pitBall(ctx, 0, pitY, 19, 0);
  } else {
    const hg = ctx.createRadialGradient(0, pitY, 2, 0, pitY, 21);
    hg.addColorStop(0, "#5a521f");
    hg.addColorStop(1, "#8c8838");
    ctx.fillStyle = hg;
    ell(ctx, 0, pitY, 21, 20);
    ctx.fill();
    ctx.strokeStyle = "#4c4a18";
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // face
  const lx = Math.max(-1, Math.min(1, p.lookX * p.face)) * 2.4;
  const ly = Math.max(-1, Math.min(1, p.lookY)) * 2;
  const ey = -18;
  const eyes = [-11, 11];
  if (p.mood === "dizzy") {
    ctx.strokeStyle = "#2a2a0c";
    ctx.lineWidth = 2;
    ctx.fillStyle = "#f4f1c8";
    for (const ex of eyes) {
      ell(ctx, ex, ey, 7.5, 7.5);
      ctx.fill();
      ctx.stroke();
      spiral(ctx, ex, ey, 5.8, t * 7 * (ex < 0 ? 1 : -1));
    }
  } else if (p.mood === "hurt") {
    ctx.strokeStyle = "#2a2a0c";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-17, ey - 5);
    ctx.lineTo(-6, ey);
    ctx.lineTo(-17, ey + 5);
    ctx.moveTo(17, ey - 5);
    ctx.lineTo(6, ey);
    ctx.lineTo(17, ey + 5);
    ctx.stroke();
  } else {
    for (const ex of eyes) {
      ctx.fillStyle = "#f4f1c8";
      ctx.strokeStyle = "#2a2a0c";
      ctx.lineWidth = 2;
      ell(ctx, ex, ey, 7.4, 6.8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#2a2a0c";
      ell(ctx, ex + lx, ey + 1 + ly, 2.6, 2.8);
      ctx.fill();
      // heavy droopy lid
      ctx.save();
      ell(ctx, ex, ey, 7.4, 6.8);
      ctx.clip();
      ctx.fillStyle = "#6b7936";
      const lid = p.mood === "tired" ? 4.4 : 2.2;
      ctx.beginPath();
      ctx.moveTo(ex - 9, ey - 9);
      ctx.lineTo(ex + 9, ey - 9);
      ctx.lineTo(ex + 9, ey + lid + (ex < 0 ? -1.8 : 1.8) * (p.mood === "tired" ? -0.6 : 1));
      ctx.lineTo(ex - 9, ey + lid + (ex < 0 ? 1.8 : -1.8) * (p.mood === "tired" ? -0.6 : 1));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = "#2a2a0c";
      ctx.lineWidth = 2;
      ell(ctx, ex, ey, 7.4, 6.8);
      ctx.stroke();
      // eye bags
      ctx.strokeStyle = "rgba(85,70,22,.8)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(ex, ey + 9, 6.5, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
    // grumpy brows
    ctx.strokeStyle = "#3f4a18";
    ctx.lineWidth = 3.4;
    if (p.mood === "grumpy") {
      line(ctx, -19, ey - 13, -4, ey - 9);
      line(ctx, 19, ey - 13, 4, ey - 9);
    } else {
      line(ctx, -19, ey - 8, -4, ey - 13);
      line(ctx, 19, ey - 8, 4, ey - 13);
    }
  }
  // forehead wrinkles
  ctx.strokeStyle = "rgba(120,110,45,.8)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-9, -36);
  ctx.quadraticCurveTo(0, -39, 9, -36);
  ctx.moveTo(-6, -31);
  ctx.quadraticCurveTo(0, -33, 6, -31);
  ctx.stroke();
  // mouth
  const mo = p.mood === "hurt" ? 0.8 : p.mouth;
  if (mo < 0.15) {
    ctx.strokeStyle = "#3a2a10";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-9, 2);
    ctx.quadraticCurveTo(0, -6, 9, 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = "#3a2410";
    ctx.strokeStyle = "#231408";
    ctx.lineWidth = 2;
    ell(ctx, 0, 1, 8 + mo * 2, 2 + mo * 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#a0583a";
    ell(ctx, 0, 1 + mo * 5, 4.5, 1.5 + mo * 2.5);
    ctx.fill();
  }
  if (p.mood === "tired") {
    // sweat drop
    const dy = (t * 26) % 18;
    ctx.fillStyle = "rgba(160,215,255,.9)";
    ctx.beginPath();
    ctx.moveTo(30, -40 + dy);
    ctx.quadraticCurveTo(35, -33 + dy, 30, -29 + dy);
    ctx.quadraticCurveTo(25, -33 + dy, 30, -40 + dy);
    ctx.fill();
  }

  // arms
  const swing = step * 6;
  const arm = (side: number, raise: number, holdPeel: boolean) => {
    const shx = side * 43;
    const shy = -2;
    const downX = side * (58 + (side < 0 ? swing : -swing) * 0.4);
    const downY = 32 + (side < 0 ? -swing : swing) * 0.4;
    const upX = side * 50;
    const upY = -62 + Math.sin(t * 14) * 2 * raise;
    const hx = downX + (upX - downX) * raise;
    const hy = downY + (upY - downY) * raise;
    ctx.strokeStyle = "#222a0e";
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.moveTo(shx, shy);
    ctx.quadraticCurveTo(shx + side * 16, shy + 14 * (1 - raise) - 4 * raise, hx, hy);
    ctx.stroke();
    ctx.strokeStyle = "#4a5e26";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(shx, shy);
    ctx.quadraticCurveTo(shx + side * 16, shy + 14 * (1 - raise) - 4 * raise, hx, hy);
    ctx.stroke();
    if (holdPeel) peelStrip(ctx, hx, hy, p.peel, p.peelBend);
    ctx.fillStyle = "#6f8236";
    ctx.strokeStyle = "#222a0e";
    ctx.lineWidth = 2.2;
    ell(ctx, hx, hy, 8, 7.5);
    ctx.fill();
    ctx.stroke();
  };
  arm(-1, p.armL, false);
  arm(1, p.armR, true);

  // pit hovering above the head
  if (p.pit === 1) {
    const r = 19 * p.pitScale;
    const bob = Math.sin(t * 5) * 3;
    pitBall(ctx, 0, -84 - r + bob, r, p.pitGlow);
  }

  if (p.stars) {
    for (let i = 0; i < 3; i++) {
      const a = t * 4 + (i * TAU) / 3;
      ctx.fillStyle = i % 2 ? "#e9f08a" : "#c8d65a";
      ctx.strokeStyle = "#4a5a18";
      ctx.lineWidth = 1.4;
      drawStar(ctx, Math.cos(a) * 28, -96 + Math.sin(a) * 7, 8, 5, 0.45, t * 3 + i);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}
