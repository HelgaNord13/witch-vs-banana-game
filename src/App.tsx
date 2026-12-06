import { useEffect, useState } from "react";
import Menu from "./components/Menu";
import GameView from "./components/GameView";
import { initAudio } from "./game/audio";
import type { Mode, Opponent, SkinId } from "./game/types";

function loadOpponent(): Opponent {
  try {
    const v = localStorage.getItem("wvb-opp");
    if (v === "banana" || v === "avocado" || v === "duo") return v;
  } catch {
    /* ignore */
  }
  return "banana";
}

function loadSkin(): SkinId {
  try {
    const v = localStorage.getItem("wvb-skin");
    if (v === "witch" || v === "girl" || v === "dog" || v === "olga") return v;
  } catch {
    /* ignore */
  }
  return "witch";
}

function loadMode(): Mode {
  try {
    const v = localStorage.getItem("wvb-mode");
    if (v === "fight" || v === "escape") return v;
  } catch {
    /* ignore */
  }
  return "fight";
}

export default function App() {
  const [screen, setScreen] = useState<"menu" | "game">("menu");
  const [skin, setSkin] = useState<SkinId>(loadSkin);
  const [mode, setMode] = useState<Mode>(loadMode);
  const [opponent, setOpponent] = useState<Opponent>(loadOpponent);
  const [touch, setTouch] = useState(() => window.matchMedia("(pointer: coarse)").matches);
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    try {
      localStorage.setItem("wvb-skin", skin);
    } catch {
      /* ignore */
    }
  }, [skin]);
  useEffect(() => {
    try {
      localStorage.setItem("wvb-mode", mode);
    } catch {
      /* ignore */
    }
  }, [mode]);

  useEffect(() => {
    try {
      localStorage.setItem("wvb-opp", opponent);
    } catch {
      /* ignore */
    }
  }, [opponent]);

  const start = () => {
    initAudio();
    setRunId((n) => n + 1);
    setScreen("game");
  };

  if (screen === "game") {
    return (
      <GameView
        key={runId}
        mode={mode}
        opponent={opponent}
        skin={skin}
        touch={touch}
        onSkin={setSkin}
        onRestart={() => {
          initAudio();
          setRunId((n) => n + 1);
        }}
        onMenu={() => setScreen("menu")}
      />
    );
  }

  return (
    <Menu
      skin={skin}
      mode={mode}
      opponent={opponent}
      touch={touch}
      onSkin={setSkin}
      onOpponent={setOpponent}
      onMode={setMode}
      onTouch={setTouch}
      onStart={start}
    />
  );
}
