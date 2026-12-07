import { expect, test, type Page } from "@playwright/test";

const url = "https://example.com/shrek.jpg?size=large&v=1";
const html = '<h2>Первый мультфильм</h2>\n<img\n  src="https://assets.codepen.io/3/kiwi.svg"\n  alt="Птица киви"\n  style="width: 300px;">\n\n<h2>Второй мультфильм</h2>';
const theory = `## Картинки\n\n\`\`\`html\n${html}\n\`\`\`\n\n[Шрек](${url} "kvantolingo:image")\n\n[Обычная ссылка](${url})\n\n![Схема](https://example.com/diagram.svg)\n\nСтрочный пример: \`<img src="image.jpg" alt="Герой" style="width: 300px;">\`.`;

async function importLesson(page: Page, format = "classic") {
  await page.route("https://example.com/**", route => route.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="green"/></svg>' }));
  await page.goto(`/?format=${format}`);
  await page.locator('input[accept=".md"]').setInputFiles({ name: "lesson.md", mimeType: "text/markdown", buffer: Buffer.from(theory) });
  await expect(page.getByRole("textbox", { name: "editable markdown" })).toContainText("Картинки");
}

async function studentView(page: Page) {
  await page.getByRole("button", { name: "Сохранить JSON", exact: true }).click();
  await page.getByRole("button", { name: "Показ ученику", exact: true }).click();
}

for (const format of ["classic", "practice-v1"]) test(`импорт, редактор, сохранение и повторное открытие: ${format}`, async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  await importLesson(page, format);
  await page.getByRole("radio", { name: "Source mode", exact: true }).click();
  await expect.poll(async () => (await page.locator(".mdxeditor-source-editor .cm-content .cm-line").allTextContents()).join("\n")).toContain(html);
  await expect(page.locator(".mdxeditor-source-editor")).toContainText(/kvantolingo\\?:image/);
  await page.getByRole("radio", { name: "Rich text", exact: true }).click();
  await page.getByRole("button", { name: "Сохранить JSON", exact: true }).click();
  await page.reload();
  await page.getByRole("button", { name: "Повторно открыть", exact: true }).click();
  await page.getByRole("radio", { name: "Source mode", exact: true }).click();
  await expect.poll(async () => (await page.locator(".mdxeditor-source-editor .cm-content .cm-line").allTextContents()).join("\n")).toContain(html);
  await page.getByRole("button", { name: "Показ ученику", exact: true }).click();
  await expect(page.locator("[data-student] pre code")).toHaveText(html);
  await expect(page.getByRole("button", { name: "Скопировать адрес", exact: true })).toHaveCount(1);
  await expect(page.locator('[data-student] img[alt="Схема"]')).toBeVisible();
  await expect(page.locator('[data-student] img[alt="Птица киви"]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("ресурс копирует только URL, обычное копирование заблокировано", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await importLesson(page);
  await studentView(page);
  const copy = page.getByRole("button", { name: "Скопировать адрес", exact: true });
  await copy.focus(); await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toHaveText("Адрес скопирован. Вставь его между кавычками после src=");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url);
  await expect(page.getByRole("link", { name: "Открыть картинку", exact: true })).toHaveAttribute("href", url);
  await expect(page.getByRole("link", { name: "Открыть картинку", exact: true })).toHaveAttribute("target", "_blank");
  const popupPromise = page.waitForEvent("popup");
  await page.getByRole("link", { name: "Открыть картинку", exact: true }).click();
  const popup = await popupPromise;
  await expect(popup).toHaveURL(url);
  await popup.close();
  const question = page.getByText("Обычный вопрос урока", { exact: true });
  await question.evaluate(element => { const range = document.createRange(); range.selectNodeContents(element); const selection = getSelection()!; selection.removeAllRanges(); selection.addRange(range); });
  await page.keyboard.press("Control+c");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url);
  const events = await question.evaluate(element => ["copy", "cut", "contextmenu"].map(type => {
    const event = new Event(type, { bubbles: true, cancelable: true }); element.dispatchEvent(event); return event.defaultPrevented;
  }));
  expect(events).toEqual([true, true, true]);
});

for (const unavailable of ["denied", "missing"]) test(`буфер ${unavailable}: запасной способ и мобильная карточка`, async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 812 });
  await page.addInitScript(mode => Object.defineProperty(navigator, "clipboard", { value: mode === "missing" ? undefined : { writeText: () => Promise.reject(new Error("Denied")) } }), unavailable);
  await importLesson(page); await studentView(page);
  const copy = page.getByRole("button", { name: "Скопировать адрес", exact: true });
  await copy.click();
  await expect(page.getByRole("status")).toContainText("Не удалось скопировать адрес");
  await expect(page.getByRole("status")).toContainText("Ctrl+L и Ctrl+C");
  await expect(page.getByRole("status")).not.toContainText("Адрес скопирован.");
  const resource = page.getByRole("group", { name: "Шрек", exact: true });
  const bounds = await resource.boundingBox();
  expect(bounds!.x).toBeGreaterThanOrEqual(0); expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(320);
  expect(await resource.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
  await copy.focus(); await page.keyboard.press("Shift+Tab");
  await expect(page.getByRole("link", { name: "Открыть картинку", exact: true })).toBeFocused();
  await resource.screenshot({ path: testInfo.outputPath("resource-mobile.png") });
});
