import { useEffect, useRef, useState } from "react";
import { Game, ESCAPE_TIME } from "../game/engine";
import { SKINS, nextSkin, type GameResult, type Mode, type Opponent, type SkinId } from "../game/types";
import { isMuted } from "../game/audio";
import { cn } from "../utils/cn";
import TouchControls from "./TouchControls";
import SpritePreview from "./SpritePreview";
import { fmtTime } from "./Menu";

interface Props {
  mode: Mode;
  opponent: Opponent;
  skin: SkinId;
  touch: boolean;
  onSkin: (s: SkinId) => void;
  onRestart: () => void;
  onMenu: () => void;
}

function useMediaQuery(q: string) {
  const [m, setM] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const h = () => setM(mq.matches);
    mq.addEventListener("change", h);
    h();
    return () => mq.removeEventListener("change", h);
  }, [q]);
  return m;
}

function SkinChips({ value, onPick }: { value: SkinId; onPick: (s: SkinId) => void }) {
  return (
    <div className="grid grid-cols-4 gap-1.5">
      {SKINS.map((s) => {
        const on = s.id === value;
        return (
          <button
            key={s.id}
            onClick={() => onPick(s.id)}
            className={cn(
              "flex flex-col items-center rounded-2xl border-2 px-2 pb-2 pt-1 text-xs font-bold transition-all",
              on ? "bg-white/15" : "border-white/10 bg-black/25 opacity-80 hover:opacity-100"
            )}
            style={on ? { borderColor: s.color, boxShadow: `0 0 24px ${s.color}66` } : undefined}
          >
            <SpritePreview kind={s.id} active={on} width={96} height={104} fluid />
            <span className="-mt-1 text-center text-[10px] leading-tight">{s.name}</span>
          </button>
        );
      })}
    </div>
  );
}

export default function GameView({ mode, opponent, skin, touch, onSkin, onRestart, onMenu }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [paused, setPaused] = useState(false);
  const [result, setResult] = useState<GameResult | null>(null);
  const [curSkin, setCurSkin] = useState<SkinId>(skin);
  const [muted, setMuted] = useState(isMuted());
  const portrait = useMediaQuery("(orientation: portrait)");

  useEffect(() => {
    const g = new Game(canvasRef.current!, {
      mode,
      opponent,
      skin,
      touch,
      onEnd: (r) => setResult(r),
      onPause: (p) => setPaused(p),
      onSkin: (s) => {
        setCurSkin(s);
        onSkin(s);
      },
    });
    gameRef.current = g;
    return () => {
      g.destroy();
      gameRef.current = null;
    };
    // the game is created once per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pickSkin = (s: SkinId) => {
    if (result) {
      setCurSkin(s);
      onSkin(s);
    } else {
      gameRef.current?.setSkin(s);
    }
  };

  const toggleMute = () => setMuted(gameRef.current?.toggleMute() ?? isMuted());

  const controlsBelow = touch && portrait;
  const reserved = 56 + (controlsBelow ? 180 : 0);
  const skinInfo = SKINS.find((s) => s.id === curSkin)!;

  return (
    <div
      className="fixed inset-0 flex flex-col items-center justify-center"
      style={{ background: "radial-gradient(ellipse at 50% 0%, #2a1856 0%, #140b27 70%)" }}
      // buttons must never keep keyboard focus: Space/Enter are game keys
      onMouseDown={(e) => {
        if ((e.target as HTMLElement).closest("button")) e.preventDefault();
      }}
    >
      <div
        className="relative"
        style={{ width: `min(100vw, calc((100dvh - ${reserved}px) * 1.6129))` }}
      >
        <canvas
          ref={canvasRef}
          className="block w-full rounded-lg shadow-[0_10px_60px_rgba(0,0,0,.6)] sm:rounded-2xl"
          style={{ aspectRatio: "1000 / 620", cursor: touch ? "default" : "crosshair" }}
        />

        {touch && !controlsBelow && !paused && !result && (
          <TouchControls getGame={() => gameRef.current} overlay accent={skinInfo.color} />
        )}

        {/* pause */}
        {paused && !result && (
          <div className="anim-pop absolute inset-0 z-20 grid place-items-center overflow-y-auto rounded-2xl bg-[#0d0620]/80 p-3 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-3xl border border-white/15 bg-[#1b1033]/95 p-5 shadow-2xl">
              <h2 className="text-center text-3xl font-black">Пауза</h2>
              <p className="mb-3 text-center text-xs text-white/50">Банан подождёт. Он как раз красуется.</p>
              <div className="mb-1 text-xs font-bold uppercase tracking-wider text-white/50">Сменить скин</div>
              <SkinChips value={curSkin} onPick={pickSkin} />
              <div className="mt-4 grid gap-2">
                <button
                  onClick={() => gameRef.current?.setPaused(false)}
                  className="rounded-xl bg-yellow-300 py-3 text-lg font-black text-[#2a1f00] shadow-[0_5px_0_#b88a00] active:translate-y-1 active:shadow-none"
                >
                  Продолжить
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={toggleMute} className="rounded-xl border border-white/20 bg-white/10 py-2.5 text-sm font-bold hover:bg-white/20">
                    {muted ? "🔇 Звук выкл" : "🔊 Звук вкл"}
                  </button>
                  <button onClick={onRestart} className="rounded-xl border border-white/20 bg-white/10 py-2.5 text-sm font-bold hover:bg-white/20">
                    ↻ Заново
                  </button>
                </div>
                <button onClick={onMenu} className="rounded-xl border border-white/20 py-2.5 text-sm font-bold text-white/80 hover:bg-white/10">
                  В главное меню
                </button>
              </div>
            </div>
          </div>
        )}

        {/* result */}
        {result && <ResultCard result={result} curSkin={curSkin} onPick={pickSkin} onRestart={onRestart} onMenu={onMenu} />}
      </div>

      {/* toolbar */}
      <div className="mt-2 flex w-full items-center justify-between gap-2 px-3 text-xs text-white/60" style={{ maxWidth: "min(100vw, 1100px)" }}>
        <div className="hidden min-w-0 truncate md:block">
          WASD — бегать · ЛКМ/Пробел — бросок · ПКМ/F — удар · Shift — рывок · E — спец · C — скин
        </div>
        <div className="ml-auto flex shrink-0 gap-2">
          <button
            onClick={() => gameRef.current?.setSkin(nextSkin(curSkin))}
            disabled={!!result}
            className="rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 font-bold text-white hover:bg-white/20 disabled:opacity-40"
          >
            🎭 Скин (C)
          </button>
          <button
            onClick={toggleMute}
            className="rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 font-bold text-white hover:bg-white/20"
          >
            {muted ? "🔇" : "🔊"}
          </button>
          <button
            onClick={() => gameRef.current?.togglePause()}
            disabled={!!result}
            className="rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 font-bold text-white hover:bg-white/20 disabled:opacity-40"
          >
            ⏸ Пауза
          </button>
        </div>
      </div>

      {controlsBelow && !paused && !result && (
        <div className="mt-1 w-full" style={{ height: 150 }}>
          <TouchControls getGame={() => gameRef.current} overlay={false} accent={skinInfo.color} />
        </div>
      )}
    </div>
  );
}

function ResultCard({
  result,
  curSkin,
  onPick,
  onRestart,
  onMenu,
}: {
  result: GameResult;
  curSkin: SkinId;
  onPick: (s: SkinId) => void;
  onRestart: () => void;
  onMenu: () => void;
}) {
  const fight = result.mode === "fight";
  const win = result.win;
  const opp = result.opponent;
  const title = fight
    ? win
      ? opp === "banana"
        ? "Банан побеждён!"
        : opp === "avocado"
          ? "Авокадо повержен!"
          : "Банан и Авокадо разгромлены!"
      : opp === "banana"
        ? "Банан победил…"
        : opp === "avocado"
          ? "Авокадо победил (еле-еле)…"
          : "Друзья победили…"
    : win
      ? "Ты сбежала!"
      : opp === "banana"
        ? "Банан поймал тебя"
        : opp === "avocado"
          ? "Авокадо тебя настиг"
          : "Тебя поймали друзья";
  const sub = fight
    ? win
      ? opp === "banana"
        ? "Теперь это просто банановое пюре. Вкусное."
        : opp === "avocado"
          ? "Теперь это просто гуакамоле. Жухловатое."
          : "Получились банан и авокадо для смузи. Дружба победила... не их."
      : opp === "avocado"
        ? "Даже без энтузиазма он справился. Отомсти!"
        : "Они ещё и хвастаются. Отомсти!"
    : win
      ? opp === "banana"
        ? "Банан выдохся и просит компот."
        : opp === "avocado"
          ? "Авокадо устал. Ему и так было лень."
          : "Банан и авокадо выдохлись и сели обниматься."
      : `Продержалась ${result.time.toFixed(1)} с из ${ESCAPE_TIME}.`;
  const accent = win ? "#ffe135" : "#ff6a8a";

  return (
    <div className="anim-pop absolute inset-0 z-20 grid place-items-center overflow-y-auto rounded-2xl bg-[#0d0620]/80 p-3 backdrop-blur-sm">
      <div
        className="w-full max-w-md rounded-3xl border-2 bg-[#1b1033]/95 p-5 text-center shadow-2xl"
        style={{ borderColor: accent, boxShadow: `0 0 60px ${accent}44` }}
      >
        <div className="text-5xl">{win ? "🏆" : "🍌"}</div>
        <h2 className="mt-1 text-3xl font-black sm:text-4xl" style={{ color: accent }}>
          {title}
        </h2>
        <p className="mt-1 text-sm text-white/70">{sub}</p>

        <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-xl bg-black/30 p-2.5">
            <div className="text-[10px] uppercase tracking-wider text-white/40">{fight ? "Время" : "Продержалась"}</div>
            <div className="text-xl font-black">{fight ? fmtTime(result.time) : `${result.time.toFixed(1)} с`}</div>
          </div>
          <div className="rounded-xl bg-black/30 p-2.5">
            <div className="text-[10px] uppercase tracking-wider text-white/40">Осталось сердец</div>
            <div className="text-xl font-black">
              {"❤".repeat(result.hpLeft) || "—"}
              <span className="ml-1 text-xs font-semibold text-white/40">{result.hpLeft}/6</span>
            </div>
          </div>
        </div>
        {result.newRecord && (
          <div className="anim-pop mt-3 rounded-xl bg-yellow-300 px-3 py-1.5 text-sm font-black text-[#2a1f00]">★ Новый рекорд! ★</div>
        )}

        <div className="mt-4 text-left text-xs font-bold uppercase tracking-wider text-white/50">Скин для следующей попытки</div>
        <div className="mt-1">
          <SkinChips value={curSkin} onPick={onPick} />
        </div>

        <div className="mt-4 grid gap-2">
          <button
            onClick={onRestart}
            className="rounded-xl bg-yellow-300 py-3 text-lg font-black text-[#2a1f00] shadow-[0_5px_0_#b88a00] active:translate-y-1 active:shadow-none"
          >
            Ещё раз!
          </button>
          <button onClick={onMenu} className="rounded-xl border border-white/20 py-2.5 text-sm font-bold text-white/80 hover:bg-white/10">
            В главное меню (режим / скин)
          </button>
        </div>
      </div>
    </div>
  );
}
