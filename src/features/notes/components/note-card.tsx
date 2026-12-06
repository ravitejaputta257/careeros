import Link from "next/link";
import { Link2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NoteDeleteButton } from "@/features/notes/components/note-delete-button";
import { NoteStateButtons } from "@/features/notes/components/note-state-buttons";
import type { NoteListItem } from "@/features/notes/types";

export function NoteCard({ note }: { note: NoteListItem }) {
  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="space-y-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <CardTitle className="text-base">
            <Link href={`/notes/${note.id}`} className="hover:underline">
              {note.title}
            </Link>
          </CardTitle>
          {note.isPinned ? <Badge variant="warning">Pinned</Badge> : null}
          {note.archived ? <Badge variant="secondary">Archived</Badge> : null}
        </div>
        <CardDescription className="line-clamp-3">{note.excerpt || "No note content."}</CardDescription>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {note.folderName ? <Badge variant="outline">{note.folderName}</Badge> : null}
          {note.tags.map((tag) => (
            <Badge key={tag.id} variant="secondary">
              {tag.name}
            </Badge>
          ))}
          {note.linkCount > 0 ? (
            <Badge variant="outline">
              <Link2 aria-hidden="true" className="mr-1 h-3 w-3" />
              {note.linkCount} linked
            </Badge>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
          <p className="text-xs text-muted-foreground">Updated {note.updatedLabel}</p>
          <div className="flex items-center gap-1">
            <NoteStateButtons
              noteId={note.id}
              isPinned={note.isPinned}
              archived={note.archived}
            />
            <Button asChild variant="ghost" size="sm">
              <Link href={`/notes/${note.id}`}>Open</Link>
            </Button>
            <NoteDeleteButton noteId={note.id} title={note.title} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
