import type { Metadata } from "next";
import Link from "next/link";
import { FilePlus2, NotebookPen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FolderManager } from "@/features/notes/components/folder-manager";
import { NoteCard } from "@/features/notes/components/note-card";
import { NoteFilters } from "@/features/notes/components/note-filters";
import { NOTE_EDITOR_NOTICE } from "@/features/notes/constants";
import { parseNoteQuery, noteQueryHref } from "@/features/notes/query";
import { requireUser } from "@/server/auth/session";
import { listFolders, listNotes, listTags } from "@/server/notes/notes-service";

export const metadata: Metadata = {
  title: "Notes",
  description: "Private notes with folders, tags, and links to your career records.",
};

type NotesPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function NotesPage({ searchParams }: NotesPageProps) {
  const user = await requireUser();
  const query = parseNoteQuery(await searchParams);
  const timeZone = user.timezone ?? "UTC";
  const [notes, folders, tags] = await Promise.all([
    listNotes(user.id, query, timeZone),
    listFolders(user.id, timeZone),
    listTags(user.id),
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <NotebookPen aria-hidden="true" className="h-7 w-7 text-primary" />
            <h1 className="text-3xl font-semibold tracking-tight">Notes</h1>
          </div>
          <p className="text-muted-foreground">
            Capture interview prep, application research, and learning notes in one private workspace.
          </p>
        </div>
        <Button asChild>
          <Link href="/notes/new">
            <FilePlus2 aria-hidden="true" className="h-4 w-4" />
            New note
          </Link>
        </Button>
      </div>

      <Card>
        <CardContent className="p-6">
          <NoteFilters
            view={notes.view}
            folderId={notes.folderId}
            unfiled={Boolean(query.unfiled)}
            tag={notes.tag}
            q={notes.q}
            sort={notes.sort}
            order={notes.order}
            folders={folders.items}
            tags={tags.items}
          />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {notes.total} {notes.total === 1 ? "note" : "notes"} · page {notes.page} of {notes.totalPages}
            </p>
          </div>

          {notes.items.length === 0 ? (
            <Card>
              <CardContent className="space-y-3 p-10 text-center">
                <NotebookPen aria-hidden="true" className="mx-auto h-8 w-8 text-muted-foreground" />
                <p className="font-medium">No notes match these filters.</p>
                <p className="text-sm text-muted-foreground">{NOTE_EDITOR_NOTICE}</p>
                <Button asChild variant="outline">
                  <Link href="/notes/new">Create your first note</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {notes.items.map((note) => (
                <NoteCard key={note.id} note={note} />
              ))}
            </div>
          )}

          {notes.totalPages > 1 ? (
            <nav className="flex items-center justify-between gap-3" aria-label="Notes pagination">
              <Button asChild variant="outline" size="sm" disabled={notes.page <= 1}>
                <Link href={noteQueryHref({ ...query, page: Math.max(1, notes.page - 1) })}>Previous</Link>
              </Button>
              <Button asChild variant="outline" size="sm" disabled={notes.page >= notes.totalPages}>
                <Link href={noteQueryHref({ ...query, page: Math.min(notes.totalPages, notes.page + 1) })}>Next</Link>
              </Button>
            </nav>
          ) : null}
        </div>

        <div className="space-y-6">
          <FolderManager initialFolders={folders.items} />
          <Card>
            <CardContent className="space-y-2 p-6 text-sm text-muted-foreground" role="note">
              <p className="font-medium text-foreground">Private by design</p>
              <p>{NOTE_EDITOR_NOTICE}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
