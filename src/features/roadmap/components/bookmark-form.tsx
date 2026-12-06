"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  RESOURCE_TYPES,
  RESOURCE_TYPE_LABELS,
} from "@/features/roadmap/constants";
import {
  createBookmarkAction,
  updateBookmarkAction,
} from "@/features/roadmap/roadmap-actions";
import {
  bookmarkCreateSchema,
  type BookmarkCreateValues,
  type BookmarkFormInput,
} from "@/features/roadmap/schemas";
import type { RoadmapResourceView } from "@/features/roadmap/types";
import { FormError } from "@/features/profile/components/profile-form-ui";

type BookmarkFormProps = {
  roadmapId: string;
  taskId: string;
  bookmark?: RoadmapResourceView;
};

export function BookmarkForm({ roadmapId, taskId, bookmark }: BookmarkFormProps) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const formId = bookmark ? `bookmark-edit-${bookmark.id}` : `bookmark-create-${taskId}`;

  const form = useForm<BookmarkFormInput, unknown, BookmarkCreateValues>({
    resolver: zodResolver(bookmarkCreateSchema),
    defaultValues: {
      title: bookmark?.title ?? "",
      url: bookmark?.url ?? "",
      type: bookmark?.type ?? "OTHER",
      rating: String(bookmark?.rating ?? 3),
    },
  });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const result = bookmark
      ? await updateBookmarkAction(roadmapId, bookmark.id, values)
      : await createBookmarkAction(roadmapId, taskId, values);

    if (!result.ok) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }

    toast.success(bookmark ? "Bookmark updated." : "Bookmark saved.");
    if (!bookmark) {
      form.reset({ title: "", url: "", type: "OTHER", rating: "3" });
    }
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4" id={formId}>
      <FormError message={formError} />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Title" htmlFor={`${formId}-title`} error={errors.title?.message}>
          <Input
            id={`${formId}-title`}
            maxLength={255}
            placeholder="Helpful article"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? `${formId}-title-error` : undefined}
            {...form.register("title")}
          />
        </FormField>
        <FormField label="URL" htmlFor={`${formId}-url`} error={errors.url?.message}>
          <Input
            id={`${formId}-url`}
            type="url"
            maxLength={2048}
            placeholder="https://…"
            aria-invalid={Boolean(errors.url)}
            aria-describedby={errors.url ? `${formId}-url-error` : undefined}
            {...form.register("url")}
          />
        </FormField>
        <FormField label="Type" htmlFor={`${formId}-type`} error={errors.type?.message}>
          <Select id={`${formId}-type`} {...form.register("type")}>
            {RESOURCE_TYPES.map((type) => (
              <option key={type} value={type}>
                {RESOURCE_TYPE_LABELS[type]}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label="Personal rating" htmlFor={`${formId}-rating`} error={errors.rating?.message} hint="From 1 to 5.">
          <Select id={`${formId}-rating`} {...form.register("rating")}>
            {[1, 2, 3, 4, 5].map((rating) => (
              <option key={rating} value={rating}>
                {rating} {rating === 1 ? "star" : "stars"}
              </option>
            ))}
          </Select>
        </FormField>
      </div>
      <Button type="submit" size="sm" disabled={form.formState.isSubmitting}>
        <Bookmark aria-hidden="true" className="h-4 w-4" />
        {form.formState.isSubmitting
          ? "Saving…"
          : bookmark
            ? "Update bookmark"
            : "Save bookmark"}
      </Button>
    </form>
  );
}
