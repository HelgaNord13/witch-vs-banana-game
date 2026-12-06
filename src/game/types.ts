export type SkinId = "witch" | "girl" | "dog" | "olga";
export type Mode = "fight" | "escape";
export type Opponent = "banana" | "avocado" | "duo";

export interface OpponentInfo {
  id: Opponent;
  name: string;
  desc: string;
}

export const OPPONENTS: OpponentInfo[] = [
  { id: "banana", name: "Банан", desc: "Быстрый, злой, кидается кожурками и тараном" },
  { id: "avocado", name: "Жухлый авокадо", desc: "Медленный, но стреляет мякотью, хлещет кожурой и бьёт косточкой" },
  { id: "duo", name: "Банан + Авокадо", desc: "Лучшие друзья дерутся вместе. Удачи." },
];

export const BOUNDS = { minX: 34, maxX: 1000 - 34, minY: 156, maxY: 620 - 26 };

export interface SkinInfo {
  id: SkinId;
  name: string;
  tagline: string;
  attack: string;
  melee: string;
  special: string;
  specialDesc: string;
  color: string;
}

export const SKINS: SkinInfo[] = [
  {
    id: "witch",
    name: "Ведьма",
    tagline: "Острая шляпа, острый ум, острое метловище.",
    attack: "Звёздные заклинания",
    melee: "Удар метлой",
    special: "Звездопад",
    specialDesc: "Взрыв магии оглушает банана и оставляет синяки на кожуре",
    color: "#a35cff",
  },
  {
    id: "girl",
    name: "Плакса с косичками",
    tagline: "Ревёт — но бьётся как лев. С мишкой наперевес.",
    attack: "Слёзные капли",
    melee: "Удар плюшевым мишкой",
    special: "Громкий рёв",
    specialDesc: "Волна рёва отбрасывает банана и смывает кожурки",
    color: "#4aa8ff",
  },
  {
    id: "dog",
    name: "Хани",
    tagline: "Белая дворняжка с рыжими ушками. Добрая — но какашками метко.",
    attack: "Какашки (воняют — замедляют)",
    melee: "Удар косточкой",
    special: "Обнимашки",
    specialDesc: "Прыгает на противника, обнимает и зализывает: он обездвижен, а Хани лечится",
    color: "#ff9a3c",
  },
  {
    id: "olga",
    name: "Ольга",
    tagline: "Рыжая, умная, с пучком и рюкзаком. Знает всё — и про банан тоже.",
    attack: "Интересные факты (3 подряд — оцепенение)",
    melee: "Удар энциклопедией",
    special: "Малышка Софья",
    specialDesc: "Достаёт из рюкзака Софью: та обливает противника молочком — урон и сильное замедление",
    color: "#3fc9a8",
  },
];

export function nextSkin(s: SkinId): SkinId {
  const i = SKINS.findIndex((k) => k.id === s);
  return SKINS[(i + 1) % SKINS.length].id;
}

export interface GameResult {
  win: boolean;
  mode: Mode;
  opponent: Opponent;
  skin: SkinId;
  time: number; // seconds
  hpLeft: number;
  newRecord: boolean;
}

export const ARENA_W = 1000;
export const ARENA_H = 620;
