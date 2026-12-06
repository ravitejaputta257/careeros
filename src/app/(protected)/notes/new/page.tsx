import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NoteForm } from "@/features/notes/components/note-form";
import { requireUser } from "@/server/auth/session";
import { listFolders, listTags } from "@/server/notes/notes-service";

export const metadata: Metadata = {
  title: "New note",
  description: "Create a private note with Markdown formatting and career-record links.",
};

export default async function NewNotePage() {
  const user = await requireUser();
  const [folders, tags] = await Promise.all([
    listFolders(user.id, user.timezone ?? "UTC"),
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

      <Card>
        <CardHeader>
          <CardTitle>Create a note</CardTitle>
          <CardDescription>
            Use Markdown formatting and add links after the note is created. Nothing is sent or shared.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <NoteForm folders={folders.items} tags={tags.items} />
        </CardContent>
      </Card>
    </div>
  );
}
