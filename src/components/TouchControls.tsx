import { useRef, useState } from "react";
import type { Game } from "../game/engine";
import { cn } from "../utils/cn";

interface Props {
  getGame: () => Game | null;
  overlay: boolean;
  accent: string;
}

function Joystick({ onMove }: { onMove: (x: number, y: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const id = useRef<number | null>(null);

  const update = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const max = r.width / 2 - 24;
    const l = Math.hypot(dx, dy);
    if (l > max) {
      dx = (dx / l) * max;
      dy = (dy / l) * max;
    }
    setKnob({ x: dx, y: dy });
    const m = l < 10 ? 0 : 1;
    onMove((dx / max) * m, (dy / max) * m);
  };

  return (
    <div
      ref={ref}
      className="touch-none relative h-36 w-36 shrink-0 rounded-full border-2 border-white/30 bg-white/10 backdrop-blur-sm"
      onPointerDown={(e) => {
        id.current = e.pointerId;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        update(e);
      }}
      onPointerMove={(e) => {
        if (id.current === e.pointerId) update(e);
      }}
      onPointerUp={(e) => {
        if (id.current === e.pointerId) {
          id.current = null;
          setKnob({ x: 0, y: 0 });
          onMove(0, 0);
        }
      }}
      onPointerCancel={() => {
        id.current = null;
        setKnob({ x: 0, y: 0 });
        onMove(0, 0);
      }}
    >
      <div
        className="absolute left-1/2 top-1/2 h-16 w-16 rounded-full border-2 border-white/60 bg-white/40 shadow-lg"
        style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
      />
    </div>
  );
}

function RoundBtn({
  label,
  sub,
  size,
  color,
  onDown,
  onUp,
}: {
  label: string;
  sub?: string;
  size: number;
  color: string;
  onDown: () => void;
  onUp?: () => void;
}) {
  const [down, setDown] = useState(false);
  return (
    <button
      className={cn(
        "touch-none flex select-none flex-col items-center justify-center rounded-full border-2 border-white/50 font-extrabold text-white shadow-lg backdrop-blur-sm transition-transform",
        down ? "scale-90" : "scale-100"
      )}
      style={{ width: size, height: size, background: down ? color : color + "99" }}
      onPointerDown={(e) => {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        setDown(true);
        onDown();
      }}
      onPointerUp={() => {
        setDown(false);
        onUp?.();
      }}
      onPointerCancel={() => {
        setDown(false);
        onUp?.();
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span className="text-sm leading-none">{label}</span>
      {sub && <span className="mt-0.5 text-[10px] font-semibold opacity-80">{sub}</span>}
    </button>
  );
}

export default function TouchControls({ getGame, overlay, accent }: Props) {
  return (
    <div
      className={cn(
        "touch-none flex w-full items-end justify-between px-4",
        overlay ? "pointer-events-none absolute inset-x-0 bottom-2 z-10" : "py-3"
      )}
    >
      <div className={cn(overlay && "pointer-events-auto")}>
        <Joystick onMove={(x, y) => getGame()?.setTouchMove(x, y)} />
      </div>
      <div className={cn("relative h-36 w-44 shrink-0", overlay && "pointer-events-auto")}>
        <div className="absolute bottom-0 right-0">
          <RoundBtn
            label="Бросок"
            size={78}
            color={accent}
            onDown={() => getGame()?.setTouchShoot(true)}
            onUp={() => getGame()?.setTouchShoot(false)}
          />
        </div>
        <div className="absolute bottom-1 left-0">
          <RoundBtn
            label="Удар"
            size={58}
            color="#ff7a59"
            onDown={() => getGame()?.setTouchMelee(true)}
            onUp={() => getGame()?.setTouchMelee(false)}
          />
        </div>
        <div className="absolute right-[52px] top-0">
          <RoundBtn label="Рывок" size={56} color="#3bc9a5" onDown={() => getGame()?.touchDash()} />
        </div>
        <div className="absolute right-0 top-1">
          <RoundBtn label="Спец" size={50} color="#e8b100" onDown={() => getGame()?.touchSpecial()} />
        </div>
      </div>
    </div>
  );
}
