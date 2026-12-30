import type { AchievementRarity } from "@/generated/prisma";
import { HTML_ROUTE_CODE } from "@/lib/html-route";
import { WINTER_CODE } from "@/lib/winter";
import { ACHIEVEMENT_RARITY_ORDER } from "@/lib/achievement-rarity";

export type Award = {
  code?: string | null;
  title: string;
  icon: string | null;
  rarity: AchievementRarity;
};

const courseClips = new Map([
  [HTML_ROUTE_CODE, {
    name: "html",
    poster: "/awards/html-key.webp",
    animation: "/awards/html-cursor.webp",
    duration: 6800,
    height: 39,
  }],
  ["PROJECT_ROUTE", {
    name: "robot",
    poster: "/awards/project-key.webp",
    animation: "/awards/project-robot.webp",
    duration: 8000,
    height: 44,
  }],
]);

export function courseClip(code: Award["code"]) {
  return code ? courseClips.get(code) : undefined;
}

const specials: ReadonlyMap<
  string,
  "python" | "world" | "gold" | "puzzle" | "cup" | "podium" | "star"
> = new Map([
  ["PYTHON_ROUTE", "python"],
  ["GODOT_ROUTE", "world"],
  ["TECHNOGTO_GOLD", "gold"],
  ["NTO_COMPLETED", "puzzle"],
  ["NTO_FINALIST", "cup"],
  ["CONTEST_WINNER", "podium"],
  ["KVANTORIUM_AMBASSADOR", "star"],
] as const);

export function sceneFor(a: Award) {
  if (a.code === WINTER_CODE) return null;
  const special = specials.get(a.code ?? "");
  if (special) return special;
  if (a.rarity === "legendary" || a.rarity === "mythic") return "crest";
  return null;
}

export function featuredAward<T extends Award>(awards: T[]) {
  return awards.reduce<T | undefined>((top, a) => {
    if (!sceneFor(a)) return top;
    return !top ||
      ACHIEVEMENT_RARITY_ORDER.indexOf(a.rarity) >
        ACHIEVEMENT_RARITY_ORDER.indexOf(top.rarity)
      ? a
      : top;
  }, undefined);
}
export type Scene = NonNullable<ReturnType<typeof sceneFor>>;

// Keep notification acknowledgements in sync with what is actually on screen.
export function visibleAwards<T extends Award>(awards: T[]) {
  const first = featuredAward(awards);
  if (!first) return awards.slice(0, 3);
  return [first, ...awards.filter((item) => item !== first).slice(0, 2)];
}
