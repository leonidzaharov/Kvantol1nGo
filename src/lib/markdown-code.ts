import { unified } from "unified";
import remarkParse from "remark-parse";

const parser = unified().use(remarkParse);

type MarkdownNode = {
  type: string;
  position?: { start: { offset?: number }; end: { offset?: number } };
  children?: MarkdownNode[];
};

/** Preserve original source, including fence lengths, indentation and attributes. */
export function protectMarkdownCode(markdown: string, transform: (prose: string) => string): string {
  let prefix = "\u0000kvanto-code-";
  while (markdown.includes(prefix)) prefix += "-";
  const chunks: string[] = [];
  let cursor = 0;
  let masked = "";
  function visit(node: MarkdownNode) {
    if (node.type === "code" || node.type === "inlineCode") {
      const start = node.position?.start.offset;
      const end = node.position?.end.offset;
      if (start !== undefined && end !== undefined) {
        masked += markdown.slice(cursor, start) + `${prefix}${chunks.length}\u0000`;
        chunks.push(markdown.slice(start, end));
        cursor = end;
      }
    } else node.children?.forEach(visit);
  }
  visit(parser.parse(markdown));
  masked += markdown.slice(cursor);
  return transform(masked).replace(new RegExp(`${prefix}(\\d+)\u0000`, "g"), (_, index: string) => chunks[Number(index)]);
}
