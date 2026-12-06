import {
  NOTE_LIST_VIEW_LABELS,
  NOTE_TARGET_TYPE_LABELS,
  type NoteListView,
  type NoteTargetTypeValue,
} from "@/features/notes/constants";
import { markdownExcerpt } from "@/features/notes/markdown";
import { formatDateTime } from "@/lib/date";

export function noteTargetTypeLabel(type: NoteTargetTypeValue): string {
  return NOTE_TARGET_TYPE_LABELS[type];
}

export function noteListViewLabel(view: NoteListView): string {
  return NOTE_LIST_VIEW_LABELS[view];
}

export function formatNoteDateTime(value: Date | string, timeZone: string): string {
  return formatDateTime(value, timeZone);
}

export function noteExcerpt(content: string): string {
  return markdownExcerpt(content);
}
