import { cn } from "@/lib/utils";
import { highlightSegments } from "@/features/search/highlight";

type HighlightedTextProps = {
  text: string;
  query: string;
  className?: string;
};

export function HighlightedText({ text, query, className }: HighlightedTextProps) {
  const segments = highlightSegments(text, query);

  return (
    <>
      {segments.map((segment, index) =>
        segment.match ? (
          <mark
            key={index}
            className={cn(
              "rounded-sm bg-primary/15 px-0.5 font-medium text-foreground",
              className,
            )}
          >
            {segment.text}
          </mark>
        ) : (
          <span key={index} className={className}>
            {segment.text}
          </span>
        ),
      )}
    </>
  );
}
