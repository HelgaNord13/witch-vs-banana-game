import { useEffect, useState } from "react";
import SpritePreview from "./SpritePreview";
import { OPPONENTS, SKINS, type Mode, type Opponent, type SkinId } from "../game/types";
import { bestKey, ESCAPE_TIME } from "../game/engine";
import { sfx } from "../game/audio";
import { cn } from "../utils/cn";

interface Props {
  skin: SkinId;
  mode: Mode;
  opponent: Opponent;
  touch: boolean;
  onSkin: (s: SkinId) => void;
  onOpponent: (o: Opponent) => void;
  onMode: (m: Mode) => void;
  onTouch: (t: boolean) => void;
  onStart: () => void;
}

export function fmtTime(s: number) {
  const m = Math.floor(s / 60);
  const r = s - m * 60;
  return `${m}:${r.toFixed(1).padStart(4, "0")}`;
}

function readBest(mode: Mode, opponent: Opponent): number | null {
  try {
    const v = parseFloat(localStorage.getItem(bestKey(mode, opponent)) || "");
    return isNaN(v) ? null : v;
  } catch {
    return null;
  }
}

function Key({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-block min-w-7 rounded-md border border-white/25 border-b-4 bg-white/10 px-1.5 py-0.5 text-center text-xs font-bold text-white">
      {children}
    </kbd>
  );
}

export default function Menu({ skin, mode, opponent, touch, onSkin, onOpponent, onMode, onTouch, onStart }: Props) {
  const [best, setBest] = useState<{ fight: number | null; escape: number | null }>({ fight: null, escape: null });
  useEffect(() => {
    setBest({ fight: readBest("fight", opponent), escape: readBest("escape", opponent) });
  }, [opponent]);

  const cur = SKINS.find((s) => s.id === skin)!;

  return (
    <div
      className="scroll-thin fixed inset-0 overflow-y-auto"
      style={{
        background:
          "radial-gradient(ellipse at 20% 0%, #4a2a7a 0%, transparent 55%), radial-gradient(ellipse at 90% 30%, #5b3a00 0%, transparent 45%), linear-gradient(180deg,#1b1033,#140b27)",
      }}
    >
      {/* floating decorative bananas */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        {[
          { l: "6%", t: "12%", s: 34, d: "0s" },
          { l: "92%", t: "8%", s: 28, d: "1.2s" },
          { l: "48%", t: "3%", s: 22, d: "0.6s" },
          { l: "3%", t: "70%", s: 30, d: "1.8s" },
          { l: "95%", t: "62%", s: 36, d: "0.3s" },
        ].map((b, i) => (
          <span
            key={i}
            className="anim-floaty absolute opacity-30"
            style={{ left: b.l, top: b.t, fontSize: b.s, animationDelay: b.d }}
          >
            🍌
          </span>
        ))}
      </div>

      <div className="relative mx-auto flex min-h-full w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* hero */}
        <header className="flex flex-col items-center justify-between gap-2 sm:flex-row">
          <div className="text-center sm:text-left">
            <p className="mb-1 text-xs font-bold uppercase tracking-[0.3em] text-fuchsia-300/80">аркада · босс-файт · побег</p>
            <h1 className="title-gradient text-5xl font-black leading-[0.95] tracking-tight sm:text-7xl">
              Ведьма
              <br />
              против Банана
            </h1>
            <p className="mt-3 max-w-md text-balance text-sm text-white/70 sm:text-base">
              Банан спелый, злой и очень быстрый. У него есть друг — жухлый авокадо, которому всё лень, но косточкой он бьёт
              больно. Дерись, подставляй кожурки под их ноги — или просто беги.
            </p>
          </div>
          <div className="relative -mb-2 flex shrink-0 items-end">
            <div className="absolute -top-1 left-2 z-10 rounded-2xl rounded-br-sm border-2 border-[#2a1f00] bg-white px-3 py-1.5 text-sm font-extrabold text-[#2a1f00] shadow-lg sm:-left-6">
              Ну, попробуй!
            </div>
            <SpritePreview kind="banana" width={190} height={220} />
            <div className="relative -ml-6">
              <div className="absolute -top-3 left-8 z-10 rounded-2xl rounded-bl-sm border-2 border-[#1f2a0c] bg-[#f4f6d6] px-3 py-1 text-xs font-bold text-[#1f2a0c] shadow-lg">
                ...лень.
              </div>
              <SpritePreview kind="avocado" width={170} height={200} />
            </div>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
          {/* skins + opponent */}
          <div className="flex flex-col gap-6">
          <section className="rounded-3xl border border-white/10 bg-white/5 p-4 backdrop-blur sm:p-5">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-fuchsia-400 text-sm text-[#1b1033]">1</span>
              Выбери скин
              <span className="ml-auto text-xs font-medium text-white/50">менять можно и прямо в бою — клавиша C</span>
            </h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {SKINS.map((s) => {
                const on = s.id === skin;
                return (
                  <button
                    key={s.id}
                    onClick={() => {
                      onSkin(s.id);
                      sfx.skin();
                    }}
                    className={cn(
                      "group relative flex flex-col items-center overflow-hidden rounded-2xl border-2 p-1.5 text-center transition-all duration-200 sm:p-2",
                      on ? "scale-[1.02] bg-white/10" : "border-white/10 bg-black/20 hover:bg-white/10"
                    )}
                    style={on ? { borderColor: s.color, boxShadow: `0 0 0 4px ${s.color}33, 0 10px 40px ${s.color}55` } : undefined}
                  >
                    {on && (
                      <span
                        className="anim-pop absolute right-1 top-1 rounded-full px-1.5 py-0.5 text-[9px] font-black text-[#1b1033] sm:right-2 sm:top-2 sm:px-2 sm:text-[11px]"
                        style={{ background: s.color }}
                      >
                        ВЫБРАН
                      </span>
                    )}
                    <div
                      className="rounded-xl"
                      style={{ background: `radial-gradient(circle at 50% 80%, ${s.color}44, transparent 70%)` }}
                    >
                      <SpritePreview kind={s.id} active={on} width={170} height={200} fluid />
                    </div>
                    <div className="mt-1 text-sm font-extrabold leading-tight sm:text-[15px]">{s.name}</div>
                    <div className="mt-0.5 text-[10px] leading-snug text-white/60 sm:text-xs">{s.tagline}</div>
                  </button>
                );
              })}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
              {[
                ["Бросок", cur.attack],
                ["Ближний бой", cur.melee],
                ["Спец", cur.special],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-black/25 px-2 py-2">
                  <div className="text-[10px] uppercase tracking-wider text-white/40">{k}</div>
                  <div className="font-bold" style={{ color: cur.color }}>
                    {v}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-2 text-center text-xs text-white/50">{cur.specialDesc}</p>
          </section>

          <section className="rounded-3xl border border-white/10 bg-white/5 p-4 backdrop-blur sm:p-5">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-lime-300 text-sm text-[#1b1033]">2</span>
              Выбери противника
            </h2>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {OPPONENTS.map((o) => {
                const on = o.id === opponent;
                const col = o.id === "banana" ? "#ffe135" : o.id === "avocado" ? "#b6d85a" : "#ff9ad5";
                return (
                  <button
                    key={o.id}
                    onClick={() => {
                      onOpponent(o.id);
                      sfx.tick();
                    }}
                    className={cn(
                      "flex flex-col items-center rounded-2xl border-2 p-2 text-center transition-all",
                      on ? "scale-[1.02] bg-white/10" : "border-white/10 bg-black/20 hover:bg-white/10"
                    )}
                    style={on ? { borderColor: col, boxShadow: `0 0 0 3px ${col}33, 0 8px 30px ${col}44` } : undefined}
                  >
                    <div className="flex h-[104px] items-end justify-center">
                      {o.id === "duo" ? (
                        <>
                          <SpritePreview kind="banana" width={64} height={100} />
                          <SpritePreview kind="avocado" width={64} height={90} className="-ml-3" />
                        </>
                      ) : (
                        <SpritePreview kind={o.id} width={96} height={104} />
                      )}
                    </div>
                    <div className="mt-1 text-sm font-extrabold leading-tight" style={on ? { color: col } : undefined}>
                      {o.name}
                    </div>
                    <div className="mt-0.5 text-[11px] leading-snug text-white/55">{o.desc}</div>
                  </button>
                );
              })}
            </div>
            {opponent !== "banana" && (
              <p className="mt-3 rounded-xl bg-lime-300/10 p-2.5 text-xs text-lime-100/90">
                🥑 Авокадо: стреляет кусочками мягкой мякоти (прилипают и замедляют), хлещет кожурой по дуге и — после долгого
                каста — роняет на тебя косточку (красный круг на земле!). Собьёшь каст уроном — он уронит её себе на ногу.
              </p>
            )}
          </section>
          </div>

          {/* mode & start */}
          <section className="flex flex-col gap-4">
            <div className="rounded-3xl border border-white/10 bg-white/5 p-4 backdrop-blur sm:p-5">
              <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-yellow-300 text-sm text-[#1b1033]">3</span>
                Выбери режим
              </h2>
              <div className="grid gap-2.5">
                {(
                  [
                    {
                      id: "fight" as Mode,
                      title: "⚔️ Бой с бананом",
                      desc: "Победи противника: у каждого три стадии и свои фокусы.",
                      rec: best.fight !== null ? `Рекорд: ${fmtTime(best.fight)}` : "Рекорда пока нет",
                    },
                    {
                      id: "escape" as Mode,
                      title: "🏃 Побег от банана",
                      desc: `Противники неуязвимы. Продержись ${ESCAPE_TIME} секунд — они будут только злее.`,
                      rec: best.escape !== null ? `Рекорд: ${best.escape.toFixed(1)} с` : "Рекорда пока нет",
                    },
                  ]
                ).map((m) => {
                  const on = m.id === mode;
                  return (
                    <button
                      key={m.id}
                      onClick={() => {
                        onMode(m.id);
                        sfx.tick();
                      }}
                      className={cn(
                        "rounded-2xl border-2 p-3 text-left transition-all",
                        on
                          ? "border-yellow-300 bg-yellow-300/15 shadow-[0_0_30px_rgba(255,225,53,.25)]"
                          : "border-white/10 bg-black/20 hover:bg-white/10"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold">{m.title}</span>
                        <span className={cn("text-[11px] font-bold", on ? "text-yellow-200" : "text-white/40")}>{m.rec}</span>
                      </div>
                      <div className="mt-0.5 text-xs text-white/65">{m.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              onClick={onStart}
              className="group relative overflow-hidden rounded-2xl bg-gradient-to-b from-yellow-200 to-yellow-400 px-6 py-4 text-2xl font-black uppercase tracking-wide text-[#2a1f00] shadow-[0_8px_0_#b88a00,0_16px_40px_rgba(255,200,0,.35)] transition-all hover:-translate-y-0.5 hover:shadow-[0_10px_0_#b88a00,0_20px_50px_rgba(255,200,0,.5)] active:translate-y-1.5 active:shadow-[0_2px_0_#b88a00]"
            >
              <span className="relative z-10">{mode === "fight" ? "В бой!" : "Бежать!"} 🍌</span>
              <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/50 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
            </button>

            <div className="rounded-3xl border border-white/10 bg-white/5 p-4 text-sm backdrop-blur">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="font-extrabold">Управление</h3>
                <button
                  onClick={() => onTouch(!touch)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-bold transition-colors",
                    touch ? "border-emerald-300 bg-emerald-300/20 text-emerald-200" : "border-white/20 text-white/60 hover:bg-white/10"
                  )}
                >
                  Сенсорные кнопки: {touch ? "вкл" : "выкл"}
                </button>
              </div>
              <ul className="grid gap-1.5 text-white/75">
                <li className="flex flex-wrap items-center gap-1">
                  <Key>W</Key>
                  <Key>A</Key>
                  <Key>S</Key>
                  <Key>D</Key> / стрелки — бегать
                </li>
                <li className="flex flex-wrap items-center gap-1">
                  <Key>ЛКМ</Key> / <Key>Пробел</Key> — бросок (мышью целишься сама)
                </li>
                <li className="flex flex-wrap items-center gap-1">
                  <Key>ПКМ</Key> / <Key>F</Key> — удар вблизи
                </li>
                <li className="flex flex-wrap items-center gap-1">
                  <Key>Shift</Key> — рывок: неуязвимость, по умолчанию прочь от банана
                </li>
                <li className="flex flex-wrap items-center gap-1">
                  <Key>E</Key> — спецприём (копится) · <Key>C</Key> — смена скина · <Key>Esc</Key> — пауза
                </li>
              </ul>
              <p className="mt-3 rounded-xl bg-yellow-300/10 p-2.5 text-xs text-yellow-100/90">
                💡 Наступишь на кожурку — поскользнёшься. А если заманишь на неё банана, он шлёпнется сам и получит урон.
                После тарана банан врезается в стену — самое время бить!
              </p>
            </div>
          </section>
        </div>

        <footer className="pb-2 text-center text-xs text-white/35">
          Ни один банан в процессе не пострадал. Ну, почти.
        </footer>
      </div>
    </div>
  );
}
