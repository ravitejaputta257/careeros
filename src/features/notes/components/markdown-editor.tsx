"use client";

import { useRef, useState } from "react";
import { Bold, Heading2, Italic, Link2, List, ListOrdered } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MarkdownPreview } from "@/features/notes/components/markdown-preview";
import { NOTE_CONTENT_MAX } from "@/features/notes/constants";

type MarkdownEditorProps = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
};

export function MarkdownEditor({ id, value, onChange, error }: MarkdownEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [showPreview, setShowPreview] = useState(true);

  const insert = (before: string, after: string, placeholder: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = value.slice(start, end) || placeholder;
    const next = `${value.slice(0, start)}${before}${selected}${after}${value.slice(end)}`;
    onChange(next.slice(0, NOTE_CONTENT_MAX));

    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  };

  const toolbar = [
    { label: "Bold", icon: Bold, run: () => insert("**", "**", "bold text") },
    { label: "Italic", icon: Italic, run: () => insert("*", "*", "italic text") },
    { label: "Heading", icon: Heading2, run: () => insert("## ", "", "Heading") },
    { label: "Bullet list", icon: List, run: () => insert("- ", "", "List item") },
    { label: "Numbered list", icon: ListOrdered, run: () => insert("1. ", "", "List item") },
    {
      label: "Link",
      icon: Link2,
      run: () => insert("[", "](https://example.com)", "link text"),
    },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {toolbar.map((item) => (
          <Button
            key={item.label}
            type="button"
            variant="outline"
            size="sm"
            aria-label={item.label}
            title={item.label}
            onClick={item.run}
          >
            <item.icon aria-hidden="true" className="h-4 w-4" />
          </Button>
        ))}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-pressed={showPreview}
          onClick={() => setShowPreview((current) => !current)}
        >
          {showPreview ? "Hide preview" : "Show preview"}
        </Button>
      </div>

      <div className={showPreview ? "grid gap-4 lg:grid-cols-2" : "grid gap-4"}>
        <div className="space-y-2">
          <Textarea
            id={id}
            ref={textareaRef}
            value={value}
            maxLength={NOTE_CONTENT_MAX}
            className="min-h-72 font-mono text-xs leading-relaxed"
            placeholder={"Write your note in Markdown…\n\n## Interview prep\n- Review system design notes"}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
            onChange={(event) => onChange(event.target.value)}
          />
          <p className="text-right text-xs text-muted-foreground">
            {value.length}/{NOTE_CONTENT_MAX}
          </p>
        </div>

        {showPreview ? (
          <div className="rounded-md border border-border bg-muted/30 p-4" aria-live="polite">
            <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Preview
            </p>
            <MarkdownPreview content={value} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
