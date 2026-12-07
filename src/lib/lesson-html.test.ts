import { describe, expect, it } from "vitest";
import { parseLessonDocument } from "./lesson-document";
import { normalizeLessonImages, normalizeTheoryHtml } from "./lesson-content";
import { extractRelativeImagePaths, importTheoryFolder, listTheoryImages, rewriteImageLinks } from "./lesson-import";

const html = '<h2>Первый мультфильм</h2>\n<img\n  src="https://assets.codepen.io/3/kiwi.svg"\n  alt="Птица киви"\n  style="width: 300px;">\n\n<h2>Второй мультфильм</h2>';

describe("учебный HTML", () => {
  it("сохраняет учебные теги и атрибуты при чтении классического урока", () => {
    const theory = `\`\`\`html\n${html}\n\`\`\``;
    const result = parseLessonDocument(JSON.stringify({ theory, questions: [] }));
    expect(result?.theory).toBe(theory);
  });

  it.each([
    ["тильды", `~~~html\n${html}\n~~~`],
    ["длинное ограждение", `\`\`\`\`markdown\n\`\`\`html\n${html}\n\`\`\`\n${html}\n\`\`\`\``],
    ["длинные тильды", `~~~~html\n~~~\n${html}\n~~~~`],
    ["строчный код", '`<img src="https://example.com/a.png" alt="A" style="width: 300px;">`'],
    ["двойные кавычки", '``пример `<img src="https://example.com/a.png">` ``'],
    ["отступ", `    ${html.replaceAll("\n", "\n    ")}`],
    ["цитата", `> ~~~html\n${html.split("\n").map(line => `> ${line}`).join("\n")}\n> ~~~`],
    ["незакрытый блок", `\`\`\`html\n${html}`],
  ])("сохраняет %s в обоих форматах и при повторном разборе", (_name, theory) => {
    const practice = { format: "practice-v1", theory, questions: [{ id: "item", variants: ["a", "b"].map(id => ({ id, type: "text", prompt: "Ответ?", correctAnswer: "4", explanation: "Объяснение" })) }] };
    for (const document of [{ theory, questions: [] }, practice]) {
      const parsed = parseLessonDocument(JSON.stringify(document));
      expect(parsed?.theory).toBe(theory);
      expect(parseLessonDocument(JSON.stringify(parsed))?.theory).toBe(theory);
    }
  });

  it("обрабатывает иллюстрации рядом с кодом и не исполняет учебный HTML", () => {
    const code = `\`\`\`html\n${html}\n\`\`\``;
    const theory = `<img src="/media/a.png" alt="Схема" width="300">\n\n${code}`;
    expect(normalizeLessonImages(normalizeTheoryHtml(theory))).toBe(`![Схема](/media/a.png)\n\n${code}`);
    expect(normalizeTheoryHtml('<script>alert(1)</script><img src="javascript:alert(1)">')).not.toMatch(/<script|<img|javascript:/);
  });

  it("импортирует настоящие иллюстрации, сохраняя примеры ссылок внутри кода", async () => {
    const example = '```markdown\n![Пример](images/example.png)\n```\n\n`![Строка](images/inline.png)`';
    const markdown = `![Схема](images/real.png)\n\n${example}`;
    expect(extractRelativeImagePaths(markdown)).toEqual(["images/real.png"]);
    expect(listTheoryImages(markdown)).toEqual([{ source: "images/real.png", alt: "Схема", count: 1 }]);
    expect(rewriteImageLinks(markdown, new Map([["images/real.png", "/media/real.png"], ["images/example.png", "/media/wrong.png"]])))
      .toBe(`![Схема](/media/real.png)\n\n${example}`);
    const file = new File([markdown], "lesson.md", { type: "text/markdown" });
    const image = new File(["image"], "real.png", { type: "image/png" });
    Object.defineProperty(image, "webkitRelativePath", { value: "lesson/images/real.png" });
    const result = await importTheoryFolder([file, image], async () => "/media/real.png");
    expect(result.markdown).toBe(`![Схема](/media/real.png)\n\n${example}`);
    expect(result.missing).toEqual([]);
  });
});
