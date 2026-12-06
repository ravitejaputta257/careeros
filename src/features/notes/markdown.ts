export type InlineToken = {
  type: "text" | "bold" | "italic" | "code" | "link";
  text: string;
  href?: string;
};

export type MarkdownBlock =
  | { type: "heading"; level: 1 | 2 | 3; tokens: InlineToken[] }
  | { type: "paragraph"; tokens: InlineToken[] }
  | { type: "list"; ordered: boolean; items: InlineToken[][] };

const INLINE_PATTERN =
  /(\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*|_[^_\n]+_|`[^`\n]+`|\[[^\]\n]+\]\([^)\s]+\))/g;

function safeHref(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol === "http:" || url.protocol === "https:") return url.toString();
    return null;
  } catch {
    return null;
  }
}

function inlineToken(value: string): InlineToken {
  if (value.startsWith("**") && value.endsWith("**")) {
    return { type: "bold", text: value.slice(2, -2) };
  }
  if (value.startsWith("__") && value.endsWith("__")) {
    return { type: "bold", text: value.slice(2, -2) };
  }
  if (value.startsWith("*") && value.endsWith("*")) {
    return { type: "italic", text: value.slice(1, -1) };
  }
  if (value.startsWith("_") && value.endsWith("_")) {
    return { type: "italic", text: value.slice(1, -1) };
  }
  if (value.startsWith("`") && value.endsWith("`")) {
    return { type: "code", text: value.slice(1, -1) };
  }

  const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(value);
  const linkText = link?.[1];
  const linkHref = link?.[2];
  if (linkText && linkHref) {
    const href = safeHref(linkHref);
    if (href) return { type: "link", text: linkText, href };
  }

  return { type: "text", text: value };
}

export function parseInline(markdown: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let lastIndex = 0;

  for (const match of markdown.matchAll(INLINE_PATTERN)) {
    const index = match.index ?? 0;
    if (index > lastIndex) tokens.push({ type: "text", text: markdown.slice(lastIndex, index) });
    tokens.push(inlineToken(match[0]));
    lastIndex = index + match[0].length;
  }

  if (lastIndex < markdown.length) tokens.push({ type: "text", text: markdown.slice(lastIndex) });
  return tokens.length > 0 ? tokens : [{ type: "text", text: "" }];
}

export function parseMarkdown(markdown: string): MarkdownBlock[] {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let paragraphLines: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;

  const flushParagraph = () => {
    if (paragraphLines.length === 0) return;
    blocks.push({ type: "paragraph", tokens: parseInline(paragraphLines.join(" ")) });
    paragraphLines = [];
  };

  const flushList = () => {
    if (!list || list.items.length === 0) return;
    blocks.push({
      type: "list",
      ordered: list.ordered,
      items: list.items.map((item) => parseInline(item)),
    });
    list = null;
  };

  for (const line of lines) {
    const trimmed = line.trim();

    if (!trimmed) {
      flushParagraph();
      flushList();
      continue;
    }

    const heading = /^(#{1,3})\s+(.*)$/.exec(trimmed);
    const headingMarkers = heading?.[1];
    const headingText = heading?.[2];
    if (headingMarkers && headingText !== undefined) {
      flushParagraph();
      flushList();
      blocks.push({
        type: "heading",
        level: headingMarkers.length as 1 | 2 | 3,
        tokens: parseInline(headingText),
      });
      continue;
    }

    const unordered = /^[-*]\s+(.*)$/.exec(trimmed);
    const ordered = /^\d+\.\s+(.*)$/.exec(trimmed);
    if (unordered || ordered) {
      flushParagraph();
      const isOrdered = Boolean(ordered);
      if (list && list.ordered !== isOrdered) flushList();
      if (!list) list = { ordered: isOrdered, items: [] };
      const itemText = ordered?.[1] ?? unordered?.[1] ?? "";
      list.items.push(itemText);
      continue;
    }

    flushList();
    paragraphLines.push(trimmed);
  }

  flushParagraph();
  flushList();
  return blocks;
}

function tokenText(token: InlineToken): string {
  return token.text;
}

export function markdownExcerpt(markdown: string, max = 180): string {
  const text = parseMarkdown(markdown)
    .flatMap((block) => {
      if (block.type === "list") return block.items.map((item) => item.map(tokenText).join(""));
      return [block.tokens.map(tokenText).join("")];
    })
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

  if (text.length <= max) return text;
  return `${text.slice(0, max).trimEnd()}…`;
}
