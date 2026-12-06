import type { ReactNode } from "react";
import {
  parseMarkdown,
  type InlineToken,
  type MarkdownBlock,
} from "@/features/notes/markdown";

function renderToken(token: InlineToken, index: number): ReactNode {
  switch (token.type) {
    case "bold":
      return <strong key={index}>{token.text}</strong>;
    case "italic":
      return <em key={index}>{token.text}</em>;
    case "code":
      return (
        <code key={index} className="rounded bg-muted px-1 py-0.5 text-[0.9em]">
          {token.text}
        </code>
      );
    case "link":
      return (
        <a
          key={index}
          href={token.href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary underline underline-offset-2"
        >
          {token.text}
        </a>
      );
    default:
      return <span key={index}>{token.text}</span>;
  }
}

function renderBlock(block: MarkdownBlock, index: number): ReactNode {
  if (block.type === "heading") {
    const content = block.tokens.map(renderToken);
    if (block.level === 1) return <h3 key={index}>{content}</h3>;
    if (block.level === 2) return <h4 key={index}>{content}</h4>;
    return <h5 key={index}>{content}</h5>;
  }

  if (block.type === "paragraph") {
    return <p key={index}>{block.tokens.map(renderToken)}</p>;
  }

  const items = block.items.map((item, itemIndex) => (
    <li key={itemIndex}>{item.map(renderToken)}</li>
  ));
  return block.ordered ? <ol key={index}>{items}</ol> : <ul key={index}>{items}</ul>;
}

export function MarkdownPreview({ content }: { content: string }) {
  const blocks = parseMarkdown(content);

  if (blocks.length === 0) {
    return <p className="text-sm text-muted-foreground">Nothing to preview yet.</p>;
  }

  return (
    <div className="space-y-3 text-sm leading-relaxed text-foreground [&_h3]:text-base [&_h3]:font-semibold [&_h4]:text-sm [&_h4]:font-semibold [&_h5]:text-sm [&_h5]:font-semibold [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5">
      {blocks.map(renderBlock)}
    </div>
  );
}
