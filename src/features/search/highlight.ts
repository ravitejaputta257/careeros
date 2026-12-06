export type HighlightSegment = {
  text: string;
  match: boolean;
};

export function highlightSegments(text: string, query: string): HighlightSegment[] {
  const source = text ?? "";
  const needle = query.trim().toLocaleLowerCase();

  if (!needle) {
    return source ? [{ text: source, match: false }] : [];
  }

  const lower = source.toLocaleLowerCase();
  const segments: HighlightSegment[] = [];
  let cursor = 0;
  let index = lower.indexOf(needle, cursor);

  while (index !== -1) {
    if (index > cursor) {
      segments.push({ text: source.slice(cursor, index), match: false });
    }
    segments.push({ text: source.slice(index, index + needle.length), match: true });
    cursor = index + needle.length;
    index = lower.indexOf(needle, cursor);
  }

  if (cursor < source.length) {
    segments.push({ text: source.slice(cursor), match: false });
  }

  return segments.length > 0 ? segments : [{ text: source, match: false }];
}

export function makeExcerpt(text: string | null | undefined, query: string, max = 180): string | null {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  if (!clean) return null;

  const needle = query.trim().toLocaleLowerCase();
  const index = needle ? clean.toLocaleLowerCase().indexOf(needle) : -1;

  if (index === -1) {
    return clean.length <= max ? clean : `${clean.slice(0, max - 1)}…`;
  }

  const start = Math.max(0, index - Math.floor(max / 4));
  const end = Math.min(clean.length, start + max);
  const prefix = start > 0 ? "…" : "";
  const suffix = end < clean.length ? "…" : "";
  return `${prefix}${clean.slice(start, end)}${suffix}`;
}

export function containsText(text: string | null | undefined, query: string): boolean {
  if (!text) return false;
  return text.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
}
