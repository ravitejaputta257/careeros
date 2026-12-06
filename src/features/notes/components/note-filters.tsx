import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  NOTE_LIST_VIEWS,
  NOTE_LIST_VIEW_LABELS,
  NOTE_ORDERS,
  NOTE_SORTS,
  type NoteListView,
  type NoteOrder,
  type NoteSort,
} from "@/features/notes/constants";
import { noteQueryHref } from "@/features/notes/query";
import type { NoteFolderView, NoteTagListItem } from "@/features/notes/types";

type NoteFiltersProps = {
  view: NoteListView;
  folderId: string | null;
  unfiled: boolean;
  tag: string | null;
  q: string | null;
  sort: NoteSort;
  order: NoteOrder;
  folders: NoteFolderView[];
  tags: NoteTagListItem[];
};

export function NoteFilters({
  view,
  folderId,
  unfiled,
  tag,
  q,
  sort,
  order,
  folders,
  tags,
}: NoteFiltersProps) {
  const hasFilters = Boolean(folderId || unfiled || tag || q || view !== "all" || sort !== "updated" || order !== "desc");

  return (
    <form method="get" action="/notes" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <FormField label="View" htmlFor="notes-view">
        <Select id="notes-view" name="view" defaultValue={view}>
          {NOTE_LIST_VIEWS.map((value) => (
            <option key={value} value={value}>
              {NOTE_LIST_VIEW_LABELS[value]}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField label="Folder" htmlFor="notes-folder">
        <Select id="notes-folder" name="folderId" defaultValue={folderId ?? ""}>
          <option value="">All folders</option>
          {folders.map((folder) => (
            <option key={folder.id} value={folder.id}>
              {folder.name} ({folder.noteCount})
            </option>
          ))}
        </Select>
      </FormField>

      <FormField label="Tag" htmlFor="notes-tag">
        <Select id="notes-tag" name="tag" defaultValue={tag ?? ""}>
          <option value="">All tags</option>
          {tags.map((item) => (
            <option key={item.id} value={item.name}>
              {item.name} ({item.noteCount})
            </option>
          ))}
        </Select>
      </FormField>

      <FormField label="Title contains" htmlFor="notes-search">
        <Input id="notes-search" name="q" defaultValue={q ?? ""} maxLength={255} placeholder="Search by title" />
      </FormField>

      <FormField label="Sort by" htmlFor="notes-sort">
        <Select id="notes-sort" name="sort" defaultValue={sort}>
          <option value="updated">Last updated</option>
          <option value="created">Created</option>
          <option value="title">Title</option>
        </Select>
      </FormField>

      <FormField label="Order" htmlFor="notes-order">
        <Select id="notes-order" name="order" defaultValue={order}>
          <option value="desc">Descending</option>
          <option value="asc">Ascending</option>
        </Select>
      </FormField>

      <label className="flex items-end gap-2 pb-2 text-sm text-foreground">
        <input type="checkbox" name="unfiled" value="true" defaultChecked={unfiled} className="h-4 w-4 accent-primary" />
        Unfiled only
      </label>

      <div className="flex items-end gap-2">
        <Button type="submit">Apply filters</Button>
        {hasFilters ? (
          <Button asChild variant="ghost">
            <Link href={noteQueryHref()}>Clear</Link>
          </Button>
        ) : null}
      </div>
    </form>
  );
}
