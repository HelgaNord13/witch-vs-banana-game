import { useEffect, useRef } from "react";
import { defaultBanana, defaultChar, drawBanana, drawCharacter } from "../game/draw";
import { defaultAvocado, drawAvocado } from "../game/drawAvocado";
import type { SkinId } from "../game/types";

interface Props {
  kind: SkinId | "banana" | "avocado";
  active?: boolean;
  width?: number;
  height?: number;
  scale?: number;
  className?: string;
  fluid?: boolean; // scale with the container width
}

export default function SpritePreview({ kind, active = false, width = 220, height = 250, scale, className, fluid }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);
  activeRef.current = active;

  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext("2d")!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = width * dpr;
    c.height = height * dpr;
    const cp = defaultChar();
    const bp = defaultBanana();
    const ap = defaultAvocado();
    const start = performance.now();
    let raf = 0;
    const s = scale ?? (kind === "banana" ? (height - 34) / 175 : kind === "avocado" ? (height - 30) / 205 : (height - 24) / 112);

    const loop = (now: number) => {
      const t = (now - start) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const gx = width / 2;
      const gy = height - 22;
      if (kind === "banana") {
        bp.t = t;
        bp.face = -1;
        bp.lookX = Math.sin(t * 0.8);
        bp.lookY = 0.2;
        bp.mouth = 0.3 + 0.2 * Math.sin(t * 3);
        bp.armR = 0.5 + 0.5 * Math.sin(t * 2.2);
        bp.armL = 0.3 + 0.3 * Math.sin(t * 1.6 + 1);
        bp.windup = Math.max(0, Math.sin(t * 1.3) - 0.6) * 1.2;
        bp.phase = 1;
        drawBanana(ctx, gx, gy, bp, s);
      } else if (kind === "avocado") {
        const m = t % 6;
        ap.t = t;
        ap.face = -1;
        ap.lookX = Math.sin(t * 0.7);
        ap.lookY = 0.2;
        ap.mood = "grumpy";
        ap.mouth = 0;
        ap.armL = 0;
        ap.armR = 0;
        ap.pit = 0;
        ap.windup = 0;
        ap.pitGlow = 0;
        ap.lean = 0.03;
        ap.peel = Math.PI / 2 - 0.2 + Math.sin(t * 2.2) * 0.08;
        ap.peelBend = 10 + Math.sin(t * 5) * 4;
        if (m > 1.2 && m < 2.0) {
          const u = Math.min(1, (m - 1.2) / 0.5);
          ap.peel = ap.peel + (-2.3 - ap.peel) * u;
          ap.armR = u;
        } else if (m >= 2.0 && m < 2.3) {
          const u = (m - 2.0) / 0.3;
          ap.peel = -2.3 + 2.6 * u;
          ap.armR = 0.5;
        }
        if (m > 3.4 && m < 5.4) {
          const u = (m - 3.4) / 2;
          ap.pit = 1;
          ap.pitScale = 1 + 0.5 * u;
          ap.pitGlow = u;
          ap.windup = u;
          ap.armL = ap.armR = 1;
          ap.peel = Math.PI / 2;
          ap.mouth = 0.4;
        }
        drawAvocado(ctx, gx, gy, ap, s);
      } else {
        const on = activeRef.current;
        cp.t = t;
        cp.moving = 0;
        cp.face = on ? (Math.sin(t * 0.7) > 0 ? 1 : -1) : 1;
        cp.lookX = Math.cos(t);
        cp.lookY = 0.3 * Math.sin(t * 1.3);
        cp.alpha = 1;
        const m = t % 3.2;
        cp.cast = on && m < 0.45 ? 1 : 0;
        cp.swing = on && m > 1.6 && m < 1.95 ? (m - 1.6) / 0.35 : -1;
        cp.aim = cp.face === 1 ? 0 : Math.PI;
        cp.wail = kind === "girl" && on && m > 2.4 && m < 3.0;
        cp.hug = kind === "dog" && on && m > 2.4 && m < 3.2;
        cp.open = kind === "olga" && on && m > 2.4 && m < 3.2;
        cp.hop = on ? Math.max(0, Math.sin(t * 5)) * 4 : 0;
        drawCharacter(ctx, kind, gx, gy, cp, s);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [kind, width, height, scale]);

  return (
    <canvas
      ref={ref}
      className={className}
      style={fluid ? { width: "100%", maxWidth: width, height: "auto", aspectRatio: `${width} / ${height}` } : { width, height }}
    />
  );
}
