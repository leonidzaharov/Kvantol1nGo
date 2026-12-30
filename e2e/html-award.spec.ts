import { expect, test } from "@playwright/test";
import pg from "pg";
import { E2E_GROUP, E2E_PIN, E2E_STUDENT, sandboxUrl } from "./sandbox";

for (const { code, title, icon, key, poster, clip } of [
  {
    code: "HTML_ROUTE", title: "Мастер разметки", icon: "⌨️", key: "html",
    poster: "/awards/html-key.webp", clip: "/awards/html-cursor.webp",
  },
  {
    code: "PROJECT_ROUTE", title: "Проект доведен до конца", icon: "🛠️", key: "robot",
    poster: "/awards/project-key.webp", clip: "/awards/project-robot.webp",
  },
]) {
  test(title + " в коллекции и профиле", async ({ page }) => {
    const db = new pg.Client({ connectionString: sandboxUrl() });
    await db.connect();
    const requests: string[] = [];
    page.on("request", (request) => {
      if (request.url().endsWith(clip)) requests.push(request.url());
    });
    try {
      await db.query(`
        WITH award AS (
          INSERT INTO e2e."Achievement" (code,title,description,icon,metric,"targetValue",rarity)
          VALUES ($2,$3,'Пройди все уроки курса.',$4,'category_completed',1,'epic')
          RETURNING id
        )
        INSERT INTO e2e."UserAchievement" ("userId","achievementId","isUnlocked",progress,"unlockedAt","notifiedAt")
        SELECT u.id,award.id,true,1,now(),null FROM e2e."User" u CROSS JOIN award WHERE u.name=$1`,
        [E2E_STUDENT, code, title, icon],
      );
      await page.goto("/");
      for (const name of ["Вводный", E2E_GROUP, E2E_STUDENT])
        await page.getByRole("button", { name }).click();
      await page.locator("#profile-pin").fill(E2E_PIN);
      await page.getByRole("button", { name: "Войти" }).click();
      await page.waitForURL("**/learn**");
      const animation = page.locator(`img[data-award="${key}"]`);
      const scene = page.getByRole("dialog", { name: title });
      const buttons = page.getByRole("button", { name: "Анимация «" + title + "»" });
      await page.setViewportSize({ width: 360, height: 720 });
      await page.goto("/profile");
      await expect(buttons).toHaveCount(1);
      expect(requests).toHaveLength(0);
      await expect(page.getByRole("alert").filter({ hasText: title })).toHaveCount(0);

      await page.goto("/achievements");
      const card = page.locator("article").filter({ hasText: title });
      await expect(card).toHaveAttribute("data-rarity", "epic");
      await expect(scene).toBeVisible({ timeout: 15000 });
      await expect(scene).toHaveAttribute("data-clip", key);
      await expect(scene.locator("img")).toHaveAttribute("src", /^blob:/);
      await expect(scene.locator("img")).toBeInViewport({ ratio: 1 });
      await expect(scene).toHaveCount(0, { timeout: 11000 });
      const result = await db.query(`
        SELECT "notifiedAt" FROM e2e."UserAchievement" ua
        JOIN e2e."Achievement" a ON ua."achievementId" = a.id WHERE a.code=$1`, [code]);
      expect(result.rows[0].notifiedAt).not.toBeNull();

      await page.reload();
      await expect(buttons).toBeVisible();
      await card.getByRole("button", { name: "Показать в профиле" }).click();
      await expect(card.getByRole("button", { name: "В профиле", exact: true })).toBeVisible();
      await expect(scene).toHaveCount(0);
      expect(requests).toHaveLength(1);
      await buttons.click();
      await expect(scene).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(scene).toHaveCount(0);

      await page.goto("/profile");
      await expect(buttons).toHaveCount(2);
      await expect(buttons.first().locator("img")).toHaveAttribute("src", poster);
      await expect(animation).toBeVisible();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(animation).toHaveCSS("background-image", "none");
      await expect(animation).toHaveCSS("pointer-events", "none");
      await expect(buttons.first()).toHaveCSS("opacity", "0");
      await expect(animation).toHaveCount(0, { timeout: 11000 });
      await expect(buttons.first()).toHaveCSS("opacity", "1");
      await buttons.last().press("Enter");
      await expect(animation).toBeVisible();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await page.keyboard.press("Escape");
      await expect(animation).toHaveCount(0);
      await expect(buttons.last()).toHaveCSS("opacity", "1");

      await page.emulateMedia({ reducedMotion: "reduce" });
      await buttons.last().click();
      await expect(animation).toHaveCount(0);
      await page.goto("/achievements");
      await buttons.click();
      await expect(scene.locator("img")).toHaveAttribute("src", poster);
    } finally {
      await db.query(`DELETE FROM e2e."Achievement" WHERE code=$1`, [code]);
      await db.end();
    }
  });
}
