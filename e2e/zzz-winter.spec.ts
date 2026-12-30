import { expect, test } from "@playwright/test";
import {
  E2E_ADMIN,
  E2E_ADMIN_PIN,
  E2E_GROUP,
  E2E_STUDENT,
  E2E_PIN,
  readStudentRewards,
} from "./sandbox";

test("Баг Мороз: предпросмотр, выключение в открытой вкладке и сохранение награды", async ({
  page: admin,
  browser,
}) => {
  const student = await browser.newPage();
  const before = await readStudentRewards();
  await admin.goto("/mentor");
  await admin.locator("#mentor-name").fill(E2E_ADMIN);
  await admin.locator("#mentor-pin").fill(E2E_ADMIN_PIN);
  await admin.getByRole("button", { name: "Войти" }).click();
  await expect(admin).toHaveURL(/\/learn/);
  await admin.goto("/admin/achievements");
  const enable = admin.getByRole("button", { name: "Включить поздравление" });
  const disable = admin.getByRole("button", { name: "Выключить поздравление" });
  await expect(enable).toBeVisible();
  await admin.getByRole("link", { name: "Предпросмотр" }).click();
  await admin.getByRole("button", { name: "Получить награду" }).click();
  await expect(
    admin.getByRole("button", { name: "Показать ещё раз" }),
  ).toBeVisible();
  await admin.getByRole("link", { name: "К ачивкам" }).first().click();
  await expect(admin.getByText(/Получили награду: 0/)).toBeVisible();
  await enable.click();
  await expect(disable).toBeVisible();
  try {
    await student.goto("/");
    for (const name of ["Вводный", E2E_GROUP, E2E_STUDENT])
      await student.getByRole("button", { name }).click();
    await student.locator("#profile-pin").fill(E2E_PIN);
    await student.getByRole("button", { name: "Войти" }).click();
    await expect(student).toHaveURL(/\/holiday$/);
    const claim = student.getByRole("button", { name: "Получить награду" });
    await student.setViewportSize({ width: 390, height: 844 });
    await expect(claim).toBeInViewport();
    await disable.click();
    await expect(enable).toBeVisible();
    await claim.click();
    await expect(student.getByText(/Праздник завершён/)).toBeVisible();
    await enable.click();
    await expect(disable).toBeVisible();
    await student.setViewportSize({ width: 1280, height: 720 });
    await student.goto("/learn");
    await claim.click();
    await student.getByRole("button", { name: "Поставить в профиль" }).click();
    await expect(student).toHaveURL(/\/profile$/);
    await expect(
      student.getByRole("button", { name: /Баг Мороз/ }),
    ).toBeVisible();
    await admin.reload();
    await expect(admin.getByText(/Получили награду: 1/)).toBeVisible();
    await admin.bringToFront();
    await disable.click();
    await expect(enable).toBeVisible();
    await student.bringToFront();
    await student.goto("/achievements");
    await expect(
      student.getByRole("heading", { name: "Баг Мороз" }),
    ).toBeVisible();
    await student.goto("/profile");
    await student.getByRole("button", { name: /Баг Мороз/ }).click();
    await expect(
      student.locator('canvas[data-effect="bug-moroz"]'),
    ).toBeVisible();
    await enable.click();
    await expect(disable).toBeVisible();
    await student.goto("/learn");
    await expect(student).toHaveURL(/\/learn$/);
    expect(await readStudentRewards()).toEqual(before);
  } finally {
    if (await disable.isVisible()) {
      await disable.click();
      await expect(enable).toBeVisible();
    }
    await student.close();
  }
});
