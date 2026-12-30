import { describe, expect, it } from "vitest";
import { courseClip, featuredAward, sceneFor, visibleAwards, type Award } from "./motion";
import { WINTER_CODE } from "@/lib/winter";
const base: Award = {
  code: null,
  title: "Моя ачивка",
  icon: null,
  rarity: "common",
};
describe("Эффекты наград", () => {
  it("выбирает ролик по коду курса и сохраняет его длительность", () => {
    expect(courseClip("PROJECT_ROUTE")).toMatchObject({ name: "robot", duration: 8000 });
    expect(courseClip("HTML_ROUTE")).toMatchObject({ name: "html", duration: 6800 });
    expect(courseClip(null)).toBeUndefined();
    expect(courseClip("PYTHON_ROUTE")).toBeUndefined();
  });
  it("определяет курс по коду даже после переименования", () => {
    expect(sceneFor({ ...base, code: "PYTHON_ROUTE", rarity: "rare" })).toBe(
      "python",
    );
    expect(sceneFor({ ...base, title: "Укротитель Python" })).toBeNull();
  });
  it.each([
    ["GODOT_ROUTE", "world"],
    ["TECHNOGTO_GOLD", "gold"],
    ["NTO_COMPLETED", "puzzle"],
    ["NTO_FINALIST", "cup"],
    ["CONTEST_WINNER", "podium"],
    ["KVANTORIUM_AMBASSADOR", "star"],
  ])("выбирает полноэкранную сцену %s", (code, scene) => {
    expect(sceneFor({ ...base, code })).toBe(scene);
  });
  it("поддерживает награды наставника без кода и отдельную зимнюю сцену", () => {
    expect(sceneFor({ ...base, rarity: "legendary" })).toBe("crest");
    expect(sceneFor({ ...base, rarity: "mythic" })).toBe("crest");
    expect(
      sceneFor({ ...base, rarity: "legendary", code: WINTER_CODE }),
    ).toBeNull();
  });
  it("выбирает одну старшую сцену и сохраняет порядок при равной редкости", () => {
    const cup = { ...base, code: "NTO_FINALIST", rarity: "mythic" } as const;
    expect(
      featuredAward([
        base,
        { ...base, code: "PYTHON_ROUTE" },
        cup,
        { ...cup, code: null },
      ]),
    ).toBe(cup);
    expect(featuredAward([base])).toBeUndefined();
  });
  it("показывает четвёртую награду первой, оставляя остальные в очереди", () => {
    const python = { ...base, code: "PYTHON_ROUTE" };
    const queue = [
      base,
      { ...base, title: "Б" },
      { ...base, title: "В" },
      python,
    ];
    expect(visibleAwards(queue)).toEqual([python, queue[0], queue[1]]);
    expect(queue[3]).toBe(python);
    expect(visibleAwards([])).toEqual([]);
  });
});
