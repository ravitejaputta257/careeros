import type {
  NoteListView,
  NoteOrder,
  NoteSort,
  NoteTargetTypeValue,
} from "@/features/notes/constants";

export type NoteTagView = {
  id: string;
  name: string;
  color: string | null;
};

export type NoteLinkView = {
  id: string;
  noteId: string;
  targetType: NoteTargetTypeValue;
  targetTypeLabel: string;
  targetId: string;
  label: string | null;
  targetLabel: string;
  href: string;
  createdLabel: string;
};

export type NoteView = {
  id: string;
  title: string;
  content: string;
  excerpt: string;
  isPinned: boolean;
  archived: boolean;
  folderId: string | null;
  folderName: string | null;
  tags: NoteTagView[];
  links: NoteLinkView[];
  createdLabel: string;
  updatedLabel: string;
};

export type NoteListItem = Omit<NoteView, "content" | "links"> & {
  linkCount: number;
};

export type NoteList = {
  items: NoteListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  view: NoteListView;
  folderId: string | null;
  tag: string | null;
  q: string | null;
  sort: NoteSort;
  order: NoteOrder;
};

export type NoteFolderView = {
  id: string;
  name: string;
  noteCount: number;
  createdLabel: string;
  updatedLabel: string;
};

export type NoteFolderList = {
  items: NoteFolderView[];
};

export type NoteTagListItem = NoteTagView & {
  noteCount: number;
};

export type NoteTagList = {
  items: NoteTagListItem[];
};

export type LinkTargetView = {
  id: string;
  targetType: NoteTargetTypeValue;
  label: string;
  href: string;
};

export type LinkTargetList = {
  items: LinkTargetView[];
};
