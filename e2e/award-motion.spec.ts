import { expect, test } from "@playwright/test";
import pg from "pg";
import {
  E2E_STUDENT,
  E2E_PIN,
  E2E_GROUP,
  readStudentRewards,
  sandboxUrl,
} from "./sandbox";

test("Ачивки: один показ, повтор с витрины, скрытая награда и уменьшение движения", async ({
  page,
}) => {
  const db = new pg.Client({ connectionString: sandboxUrl() });
  await db.connect();
  const before = await readStudentRewards();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  try {
    // Explicit schema, even when the pg driver ignores the URL schema parameter.
    const { rows } =
      await db.query(`INSERT INTO e2e."Achievement" (code,title,description,icon,metric,"targetValue",rarity,"isHidden") VALUES
 ('PYTHON_ROUTE','Укротитель Python','Курс','🐍','manual_award',1,'rare',false),
 ('NTO_FINALIST','Финалист НТО','Кубок','🏆','manual_award',1,'mythic',false),
 ('TEST_SECRET','Секрет для теста','Секрет','💡','manual_award',1,'rare',true),
 ('TEN_LESSONS','Мишень','Цель','🎯','manual_award',1,'common',false) RETURNING id,code`);
    const ids = rows.filter((a) => a.code !== "TEST_SECRET").map((a) => a.id);
    await db.query(
      `INSERT INTO e2e."UserAchievement" ("userId","achievementId","isUnlocked",progress,"unlockedAt")
 SELECT u.id,a.id,true,1,now() FROM e2e."User" u CROSS JOIN e2e."Achievement" a WHERE u.name=$1 AND a.id=ANY($2::int[])`,
      [E2E_STUDENT, ids],
    );
    const cupImage = page.waitForResponse("**/awards/cup.webp");
    await page.goto("/");
    for (const name of ["Вводный", E2E_GROUP, E2E_STUDENT])
      await page.getByRole("button", { name }).click();
    await page.locator("#profile-pin").fill(E2E_PIN);
    await page.getByRole("button", { name: "Войти" }).click();
    const canvas = page.locator("canvas[data-award]");
    await expect(canvas).toHaveAttribute("data-award", "cup", {
      timeout: 15000,
    });
    expect((await cupImage).ok()).toBe(true);
    await expect(page.getByRole("dialog")).toHaveCount(1);
    await page.keyboard.press("Escape");
    await expect(canvas).toHaveCount(0);
    await page.goto("/achievements");
    await expect(
      page.getByRole("button", { name: /Секрет для теста/ }),
    ).toHaveCount(0);
    const trigger = page
      .getByRole("button", { name: "Анимация «Укротитель Python»" })
      .first();
    const landscape = page.waitForResponse("**/awards/python-gate.webp");
    await trigger.click();
    expect((await landscape).ok()).toBe(true);
    await expect(canvas).toHaveAttribute("data-award", "python");
    await page.getByRole("button", { name: "Закрыть анимацию" }).click();
    await page
      .getByRole("button", { name: "Анимация «Мишень»" })
      .first()
      .click();
    await expect(canvas).toHaveAttribute("data-award", "mini");
    await expect(canvas).toHaveCount(0);
    await page
      .locator("article")
      .filter({ has: page.getByRole("heading", { name: "Укротитель Python" }) })
      .getByRole("button", { name: "Показать в профиле" })
      .click();
    await expect(
      page.getByRole("button", { name: "В профиле", exact: true }),
    ).toBeVisible();
    await page.goto("/profile");
    await expect(canvas).toHaveAttribute("data-award", "mini");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(canvas).toHaveCount(0, { timeout: 6000 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 360, height: 720 });
    await page.reload();
    await page
      .getByRole("button", { name: "Анимация «Укротитель Python»" })
      .first()
      .waitFor();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.getByRole("button", { name: "Анимация «Укротитель Python»" }).first().click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(canvas).toHaveCount(0);
    await page.goto("/achievements");
    const portrait = page.waitForResponse("**/awards/python-gate-tall.webp");
    await page
      .getByRole("button", { name: "Анимация «Укротитель Python»" })
      .first()
      .click();
    expect((await portrait).ok()).toBe(true);
    await expect(canvas).toBeVisible();
    await page.locator("dialog").click();
    await expect(canvas).toHaveCount(0);
    expect(await readStudentRewards()).toEqual(before);
    expect(errors).toEqual([]);
  } finally {
    await db.query(
      `DELETE FROM e2e."Achievement" WHERE code IN ('PYTHON_ROUTE','NTO_FINALIST','TEST_SECRET','TEN_LESSONS')`,
    );
    await db.end();
  }
});
