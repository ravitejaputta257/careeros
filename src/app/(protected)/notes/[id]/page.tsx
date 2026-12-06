import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LinkManager } from "@/features/notes/components/link-manager";
import { MarkdownPreview } from "@/features/notes/components/markdown-preview";
import { NoteDeleteButton } from "@/features/notes/components/note-delete-button";
import { NoteForm } from "@/features/notes/components/note-form";
import { NoteStateButtons } from "@/features/notes/components/note-state-buttons";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requireUser } from "@/server/auth/session";
import { getNote, listFolders, listTags } from "@/server/notes/notes-service";

export const metadata: Metadata = {
  title: "Note detail",
  description: "Read, edit, and link a private CareerOS note.",
};

type NoteDetailPageProps = { params: Promise<{ id: string }> };

export default async function NoteDetailPage({ params }: NoteDetailPageProps) {
  const { id } = await params;
  const user = await requireUser();
  const timeZone = user.timezone ?? "UTC";

  let note;
  try {
    note = await getNote(user.id, id, timeZone);
  } catch (error) {
    if (!(error instanceof NotFoundError) && !(error instanceof ValidationError)) throw error;
  }
  if (!note) notFound();

  const [folders, tags] = await Promise.all([
    listFolders(user.id, timeZone),
    listTags(user.id),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/notes">
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          Back to notes
        </Link>
      </Button>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {note.folderName ? <Badge variant="outline">{note.folderName}</Badge> : null}
          {note.tags.map((tag) => (
            <Badge key={tag.id} variant="secondary">{tag.name}</Badge>
          ))}
          {note.isPinned ? <Badge variant="warning">Pinned</Badge> : null}
          {note.archived ? <Badge variant="secondary">Archived</Badge> : null}
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">{note.title}</h1>
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <CalendarDays aria-hidden="true" className="h-3.5 w-3.5" />
            Created {note.createdLabel}
          </span>
          <span aria-hidden="true">·</span>
          <span>Updated {note.updatedLabel}</span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Note content</CardTitle>
              <CardDescription>Rendered from Markdown. Links open in a new tab.</CardDescription>
            </CardHeader>
            <CardContent>
              <MarkdownPreview content={note.content} />
            </CardContent>
          </Card>

          <LinkManager noteId={note.id} initialLinks={note.links} />
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Actions</CardTitle>
              <CardDescription>Private note controls.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <NoteStateButtons
                noteId={note.id}
                isPinned={note.isPinned}
                archived={note.archived}
              />
              <NoteDeleteButton noteId={note.id} title={note.title} redirectTo="/notes" />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Edit note</CardTitle>
              <CardDescription>Open the editor to change content, folder, or tags.</CardDescription>
            </CardHeader>
            <CardContent>
              <details className="group">
                <summary className="cursor-pointer list-none rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  Open editor
                </summary>
                <div className="pt-5">
                  <NoteForm
                    folders={folders.items}
                    tags={tags.items}
                    note={{
                      id: note.id,
                      title: note.title,
                      content: note.content,
                      folderId: note.folderId,
                      isPinned: note.isPinned,
                      tags: note.tags,
                    }}
                  />
                </div>
              </details>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
