import { marked } from "marked";
import sanitizeHtml from "sanitize-html";

const allowedTags = [
  ...sanitizeHtml.defaults.allowedTags,
  "h1",
  "h2",
  "h3",
  "h4",
  "pre",
  "code",
  "img",
  "span",
  "hr",
];

export function renderMarkdown(markdown: string): string {
  const raw = marked.parse(markdown);
  const html = typeof raw === "string" ? raw : "";

  return sanitizeHtml(html, {
    allowedTags,
    allowedAttributes: {
      a: ["href", "name", "target", "rel"],
      img: ["src", "alt"],
      span: ["class"],
      code: ["class"],
    },
    allowedSchemes: ["http", "https", "mailto"],
  });
}
