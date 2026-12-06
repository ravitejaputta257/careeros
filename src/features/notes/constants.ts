export const NOTE_TARGET_TYPES = [
  "APPLICATION",
  "RESUME_VERSION",
  "ROADMAP_TASK",
  "DSA_PROBLEM",
  "INTERVIEW_SESSION",
] as const;

export const NOTE_TARGET_TYPE_LABELS: Record<NoteTargetTypeValue, string> = {
  APPLICATION: "Application",
  RESUME_VERSION: "Resume version",
  ROADMAP_TASK: "Roadmap task",
  DSA_PROBLEM: "DSA problem",
  INTERVIEW_SESSION: "Interview session",
};

export const NOTE_LIST_VIEWS = ["all", "pinned", "archived"] as const;

export const NOTE_LIST_VIEW_LABELS: Record<NoteListView, string> = {
  all: "All notes",
  pinned: "Pinned",
  archived: "Archived",
};

export const NOTE_SORTS = ["updated", "created", "title"] as const;
export const NOTE_ORDERS = ["asc", "desc"] as const;

export const NOTE_PAGE_SIZE = 20;
export const NOTE_TITLE_MAX = 255;
export const NOTE_CONTENT_MAX = 20000;
export const NOTE_TAG_NAME_MAX = 100;
export const NOTE_FOLDER_NAME_MAX = 255;
export const NOTE_MAX_TAGS = 10;

export const NOTE_EDITOR_NOTICE =
  "Notes are private to your workspace. Formatting is saved with your note; links to career records are stored separately and never change the linked record.";

export type NoteTargetTypeValue = (typeof NOTE_TARGET_TYPES)[number];
export type NoteListView = (typeof NOTE_LIST_VIEWS)[number];
export type NoteSort = (typeof NOTE_SORTS)[number];
export type NoteOrder = (typeof NOTE_ORDERS)[number];
