import { expect, test } from "@playwright/test";

test("glass profile switches content and pauses without changing its angle", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/creator");
  const profile = page.locator("[data-creator-profile]");
  const canvas = profile.locator("canvas");
  await expect(profile.getByRole("button", { name: "Приостановить вращение", exact: true })).toBeVisible();
  await profile.getByRole("button", { name: "Опыт", exact: true }).click();
  await expect(profile.getByRole("status")).toHaveText("∞ XP");
  await profile.getByRole("button", { name: "Следующий раздел", exact: true }).click();
  await expect(profile.getByRole("button", { name: "Выбор", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.evaluate(() => document.fonts.ready);
  await expect(profile.getByRole("status")).toHaveText("Учиться - 1000 возможностей. Не учиться - 1000 причин.");
  // Read the actual shader state. The pause must freeze the displayed angle.
  const before = await canvas.evaluate(element => {
    const gl = (element as HTMLCanvasElement).getContext("webgl2")!;
    const program = gl.getParameter(gl.CURRENT_PROGRAM);
    return Array.from(gl.getUniform(program, gl.getUniformLocation(program, "uRotation")!) as Float32Array);
  });
  await profile.getByRole("button", { name: "Приостановить вращение", exact: true }).click();
  const paused = await canvas.evaluate(element => {
    const gl = (element as HTMLCanvasElement).getContext("webgl2")!;
    const program = gl.getParameter(gl.CURRENT_PROGRAM);
    return Array.from(gl.getUniform(program, gl.getUniformLocation(program, "uRotation")!) as Float32Array);
  });
  expect(Math.abs(paused[1] - before[1])).toBeLessThan(0.5);
  const frozen = await canvas.screenshot();
  await page.waitForTimeout(300);
  expect(await canvas.screenshot()).toEqual(frozen);
  const bounds = await canvas.boundingBox();
  expect(bounds).not.toBeNull();
  await page.mouse.move(bounds!.x + bounds!.width / 2, bounds!.y + bounds!.height / 2);
  await page.mouse.down();
  await page.mouse.move(bounds!.x + bounds!.width / 2 + 90, bounds!.y + bounds!.height / 2, { steps: 6 });
  await page.mouse.up();
  expect(await canvas.screenshot()).not.toEqual(frozen);
  await profile.getByRole("button", { name: "Наставник", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(profile.getByRole("button", { name: "Наставник", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(profile.getByRole("link", { name: "В рейтинг", exact: true })).toHaveAttribute("href", "/leaderboard");
  expect(errors).toEqual([]);
});

test("mobile reduced-motion profile is static and fits the viewport", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/creator");
  const profile = page.locator("[data-creator-profile]");
  const canvas = profile.locator("canvas");
  await expect(canvas).toHaveCSS("opacity", "1");
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.check('400 40px "Creator Gothic"', "Учиться"))).toBe(true);
  await expect(profile.getByRole("button", { name: "Приостановить вращение", exact: true })).toHaveCount(0);
  const frozen = await canvas.screenshot();
  await page.waitForTimeout(300);
  expect(await canvas.screenshot()).toEqual(frozen);
  await profile.getByRole("button", { name: "Опыт", exact: true }).click();
  await expect(profile.getByRole("button", { name: "Опыт", exact: true })).toHaveAttribute("aria-pressed", "true");
  expect(await canvas.screenshot()).not.toEqual(frozen);
  await profile.getByRole("button", { name: "Выбор", exact: true }).click();
  await expect(profile.getByRole("status")).toHaveText("Учиться - 1000 возможностей. Не учиться - 1000 причин.");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("profile remains readable when WebGL is unavailable", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = new Proxy(original, {
      apply(target, receiver, args) {
        if (String(args[0]).startsWith("webgl")) return null;
        return Reflect.apply(target, receiver, args);
      },
    });
  });
  await page.goto("/creator");
  const profile = page.locator("[data-creator-profile]");
  await expect(profile.getByText("Леонид", { exact: true })).toBeVisible();
  await profile.getByRole("button", { name: "Выбор", exact: true }).click();
  await expect(profile.getByRole("status")).toHaveText("Учиться - 1000 возможностей. Не учиться - 1000 причин.");
  const longestLine = profile.getByText("1000 возможностей", { exact: true });
  await expect(longestLine).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const bounds = await longestLine.boundingBox();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(375);
});

test("losing the graphics context restores the readable profile", async ({ page }) => {
  await page.goto("/creator");
  const profile = page.locator("[data-creator-profile]");
  const canvas = profile.locator("canvas");
  await expect(canvas).toHaveCSS("opacity", "1");
  await canvas.evaluate(element => (element as HTMLCanvasElement).getContext("webgl2")!.getExtension("WEBGL_lose_context")!.loseContext());
  await expect(canvas).toHaveCSS("opacity", "0");
  await expect(profile.getByText("Леонид", { exact: true })).toBeVisible();
  await profile.getByRole("button", { name: "Опыт", exact: true }).click();
  await expect(profile.getByText("∞", { exact: true })).toBeVisible();
});
