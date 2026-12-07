import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Markdown } from "./Markdown";

describe("ресурсы преподавателя", () => {
  it("показывает действия только для явно отмеченного ресурса", () => {
    const url = "https://example.com/image.jpg?size=large&v=1";
    const html = renderToStaticMarkup(createElement(Markdown, null,
      `[Шрек](${url} "kvantolingo:image")\n\n[Обычная ссылка](${url})\n\n\`[Пример](${url} "kvantolingo:image")\``,
    ));
    expect(html.match(/Скопировать адрес/g)).toHaveLength(1);
    expect(html).toContain("Открыть картинку");
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it.each(["javascript:alert(1)", "data:image/svg+xml,test", "//example.com/a.png", "/media/example.png"])("не даёт копировать неподготовленный адрес %s", (url) => {
    const html = renderToStaticMarkup(createElement(Markdown, null, `[Ресурс](<${url}> "kvantolingo:image")`));
    expect(html).not.toContain("Скопировать адрес");
    expect(html).not.toContain('href="javascript:');
  });
});

describe("Markdown highlights", () => {
  it.each([
    ["plain paragraph", "==Открой ссылку.=="],
    ["plain list item", "1. ==Открой ссылку.=="],
    ["bold inside a highlighted paragraph", "==Открой **ссылку**.=="],
    ["highlight inside bold text", "**==Открой ссылку.==**"],
    ["italic inside a highlight", "==Открой *ссылку*.=="],
    ["highlight inside italic text", "*==Открой ссылку.==*"],
    ["heading", "## ==Проверь **работу**=="],
    ["table", "| ==**Шаг**== |\n| --- |\n| ==Открой **ссылку**== |"],
  ])("renders %s without marker characters", (_name, markdown) => {
    const html = renderToStaticMarkup(createElement(Markdown, null, markdown));
    expect(html).not.toContain("==");
    expect(html).toContain("<mark");
  });

  it("preserves links and inline code inside a highlight", () => {
    const html = renderToStaticMarkup(createElement(Markdown, null,
      "==Открой [работу](https://example.com/) и проверь `x == 2`.==",
    ));

    expect(html).toMatch(/<mark[^>]*>Открой <a [^>]*href="https:\/\/example\.com\/"[^>]*>работу<\/a> и проверь <code[^>]*>x == 2<\/code>\.<\/mark>/);
  });

  it("renders separate highlights without absorbing text between them", () => {
    const html = renderToStaticMarkup(createElement(Markdown, null,
      "==**Первый**== затем ==*второй*==.",
    ));

    expect(html.match(/<mark\b/g)).toHaveLength(2);
    expect(html).toContain("</mark> затем <mark");
    expect(html).not.toContain("==");
  });

  it.each([
    ["inline code", "`==текст==`"],
    ["fenced code", "```python\nif a == b == c:\n    print('==текст==')\n```"],
    ["escaped markers", "\\=\\=текст\\=\\="],
    ["unclosed highlight", "==текст"],
    ["different paragraphs", "==Первый абзац\n\nВторой абзац=="],
    ["different list items", "1. ==Первый\n2. Второй=="],
  ])("keeps literal equal signs in %s", (_name, markdown) => {
    const html = renderToStaticMarkup(createElement(Markdown, null, markdown));

    expect(html).not.toContain("<mark");
    expect(html).toContain("==");
  });

  it("preserves callouts containing highlighted bold text", () => {
    const html = renderToStaticMarkup(createElement(Markdown, null,
      ":::note[Подсказка]\n==Проверь **ссылку**.==\n:::",
    ));

    expect(html).toContain('role="note"');
    expect(html).toContain("Подсказка");
    expect(html).toMatch(/<mark[^>]*>Проверь <strong[^>]*>ссылку<\/strong>\.<\/mark>/);
    expect(html).not.toContain("==");
  });

  it("highlights an entire list item containing bold text", () => {
    const html = renderToStaticMarkup(createElement(Markdown, null,
      "1. ==Открой **ссылку** в другой вкладке.==",
    ));

    expect(html).not.toContain("==");
    expect(html).toMatch(/<mark[^>]*>Открой <strong[^>]*>ссылку<\/strong> в другой вкладке\.<\/mark>/);
  });
});
