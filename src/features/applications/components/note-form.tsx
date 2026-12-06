"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { addNoteAction } from "@/features/applications/application-actions";
import { FormField } from "@/components/ui/form-field";
import {
  applicationNoteSchema,
  type ApplicationNoteValues,
} from "@/features/applications/schemas";

export function NoteForm({ id }: { id: string }) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ApplicationNoteValues>({
    resolver: zodResolver(applicationNoteSchema),
    defaultValues: { note: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const result = await addNoteAction(id, values.note);

    if (!result.ok) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }

    form.reset();
    toast.success("Note added.");
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-3">
      {formError ? (
        <p role="alert" className="text-xs text-destructive">
          {formError}
        </p>
      ) : null}
      <FormField label="Add a note" htmlFor="application-note" error={form.formState.errors.note?.message}>
        <Textarea
          id="application-note"
          rows={3}
          placeholder="Recap a call, interview, or next step..."
          aria-invalid={Boolean(form.formState.errors.note)}
          aria-describedby={form.formState.errors.note ? "application-note-error" : undefined}
          {...form.register("note")}
        />
      </FormField>
      <Button type="submit" size="sm" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Adding..." : "Add note"}
      </Button>
    </form>
  );
}
