"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { MarkdownEditor } from "@/features/notes/components/markdown-editor";
import {
  NOTE_EDITOR_NOTICE,
  NOTE_TAG_NAME_MAX,
  NOTE_TITLE_MAX,
} from "@/features/notes/constants";
import {
  createNoteAction,
  updateNoteAction,
} from "@/features/notes/notes-actions";
import { noteCreateSchema, type NoteFormInput } from "@/features/notes/schemas";
import type { NoteFolderView, NoteTagListItem } from "@/features/notes/types";
import { FormError } from "@/features/profile/components/profile-form-ui";

type NoteFormProps = {
  folders: NoteFolderView[];
  tags: NoteTagListItem[];
  note?: {
    id: string;
    title: string;
    content: string;
    folderId: string | null;
    isPinned: boolean;
    tags: Array<{ name: string }>;
  };
};

export function NoteForm({ folders, tags, note }: NoteFormProps) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [tagsText, setTagsText] = useState(note?.tags.map((tag) => tag.name).join(", ") ?? "");
  const formId = note ? `note-edit-${note.id}` : "note-create";

  const form = useForm<NoteFormInput>({
    resolver: zodResolver(noteCreateSchema),
    defaultValues: {
      title: note?.title ?? "",
      content: note?.content ?? "",
      folderId: note?.folderId ?? null,
      tags: note?.tags.map((tag) => tag.name) ?? [],
      isPinned: note?.isPinned ?? false,
    },
  });
  const errors = form.formState.errors;
  const content = form.watch("content") ?? "";
  const isPinned = form.watch("isPinned") ?? false;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const parsedTags = tagsText
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    const payload = { ...values, tags: parsedTags, folderId: values.folderId || null };
    const result = note
      ? await updateNoteAction(note.id, payload)
      : await createNoteAction(payload);

    if (!result.ok) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }

    toast.success(note ? "Note saved." : "Note created.");
    if (!note) {
      router.push(`/notes/${result.data.id}`);
      return;
    }
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <FormError message={formError} />

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Title" htmlFor={`${formId}-title`} error={errors.title?.message}>
          <Input
            id={`${formId}-title`}
            maxLength={NOTE_TITLE_MAX}
            placeholder="Interview preparation plan"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? `${formId}-title-error` : undefined}
            {...form.register("title")}
          />
        </FormField>

        <FormField label="Folder" htmlFor={`${formId}-folder`} error={errors.folderId?.message}>
          <Select id={`${formId}-folder`} {...form.register("folderId")}>
            <option value="">Unfiled</option>
            {folders.map((folder) => (
              <option key={folder.id} value={folder.id}>
                {folder.name}
              </option>
            ))}
          </Select>
        </FormField>
      </div>

      <FormField
        label="Tags"
        htmlFor={`${formId}-tags`}
        error={errors.tags?.message}
        hint={`Comma-separated, up to 10 tags. ${tags.length > 0 ? `Existing: ${tags.map((tag) => tag.name).join(", ")}.` : ""}`}
      >
        <Input
          id={`${formId}-tags`}
          value={tagsText}
          maxLength={NOTE_TAG_NAME_MAX * 10}
          placeholder="interview, system-design, react"
          onChange={(event) => setTagsText(event.target.value)}
        />
      </FormField>

      <FormField
        label="Content"
        htmlFor={`${formId}-content`}
        error={errors.content?.message}
        hint={NOTE_EDITOR_NOTICE}
      >
        <MarkdownEditor
          id={`${formId}-content`}
          value={content}
          error={errors.content?.message}
          onChange={(value) => form.setValue("content", value, { shouldDirty: true, shouldValidate: true })}
        />
      </FormField>

      <label className="flex items-center gap-2 text-sm text-foreground">
        <Checkbox
          checked={isPinned}
          {...form.register("isPinned")}
        />
        Pin this note to the top of the active list
      </label>

      <Button type="submit" disabled={form.formState.isSubmitting}>
        <Save aria-hidden="true" className="h-4 w-4" />
        {form.formState.isSubmitting ? "Saving…" : note ? "Save changes" : "Create note"}
      </Button>
    </form>
  );
}
