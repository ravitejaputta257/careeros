"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm, type FieldErrors } from "react-hook-form";
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DeleteButton } from "@/components/ui/delete-button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  RESUME_SECTION_TYPES,
  RESUME_SECTION_LABELS,
  type ResumeSectionTypeValue,
} from "@/features/resume/constants";
import {
  defaultResumeSectionContent,
  resumeSectionCreateSchema,
  type ResumeSectionFormValues,
} from "@/features/resume/schemas";
import {
  deleteResumeSectionAction,
  reorderResumeSectionsAction,
  saveResumeSectionAction,
} from "@/features/resume/resume-actions";
import {
  FormActions,
  FormError,
} from "@/features/profile/components/profile-form-ui";
import type { ResumeSectionItem } from "@/features/resume/types";

type FieldKind = "text" | "textarea" | "date" | "url" | "checkbox" | "bullets";
type ItemField = { name: string; label: string; kind: FieldKind; className?: string };

const ITEM_FIELDS: Record<ResumeSectionTypeValue, ItemField[]> = {
  SUMMARY: [],
  CUSTOM: [],
  EXPERIENCE: [
    { name: "company", label: "Company", kind: "text" },
    { name: "title", label: "Title", kind: "text" },
    { name: "location", label: "Location", kind: "text" },
    { name: "startDate", label: "Start date", kind: "date" },
    { name: "endDate", label: "End date", kind: "date" },
    { name: "current", label: "Current role", kind: "checkbox" },
    { name: "bullets", label: "Achievement bullets (one per line)", kind: "bullets" },
  ],
  EDUCATION: [
    { name: "institution", label: "Institution", kind: "text" },
    { name: "degree", label: "Degree", kind: "text" },
    { name: "fieldOfStudy", label: "Field of study", kind: "text" },
    { name: "startDate", label: "Start date", kind: "date" },
    { name: "endDate", label: "End date", kind: "date" },
    { name: "current", label: "Current", kind: "checkbox" },
    { name: "grade", label: "Grade", kind: "text" },
    { name: "description", label: "Description", kind: "textarea" },
  ],
  PROJECTS: [
    { name: "name", label: "Project name", kind: "text" },
    { name: "role", label: "Role", kind: "text" },
    { name: "techStack", label: "Tech stack (comma separated)", kind: "text" },
    { name: "url", label: "Project URL", kind: "url" },
    { name: "repoUrl", label: "Repository URL", kind: "url" },
    { name: "startDate", label: "Start date", kind: "date" },
    { name: "endDate", label: "End date", kind: "date" },
    { name: "description", label: "Description", kind: "textarea" },
    { name: "bullets", label: "Outcome bullets (one per line)", kind: "bullets" },
  ],
  SKILLS: [
    { name: "name", label: "Skill", kind: "text" },
    { name: "category", label: "Category", kind: "text" },
    { name: "level", label: "Level", kind: "text" },
  ],
  CERTIFICATIONS: [
    { name: "name", label: "Certification", kind: "text" },
    { name: "issuer", label: "Issuer", kind: "text" },
    { name: "issuedAt", label: "Issued on", kind: "date" },
    { name: "expiresAt", label: "Expires on", kind: "date" },
    { name: "credentialId", label: "Credential ID", kind: "text" },
    { name: "credentialUrl", label: "Credential URL", kind: "url" },
  ],
  AWARDS: [
    { name: "name", label: "Award", kind: "text" },
    { name: "issuer", label: "Issuer", kind: "text" },
    { name: "date", label: "Date", kind: "date" },
    { name: "detail", label: "Detail", kind: "textarea" },
    { name: "url", label: "URL", kind: "url" },
  ],
  PUBLICATIONS: [
    { name: "title", label: "Title", kind: "text" },
    { name: "venue", label: "Venue", kind: "text" },
    { name: "date", label: "Date", kind: "date" },
    { name: "detail", label: "Detail", kind: "textarea" },
    { name: "url", label: "URL", kind: "url" },
  ],
  LANGUAGES: [
    { name: "language", label: "Language", kind: "text" },
    { name: "proficiency", label: "Proficiency", kind: "text" },
  ],
  LINKS: [
    { name: "label", label: "Label", kind: "text" },
    { name: "url", label: "URL", kind: "url" },
  ],
};

function nestedError(errors: FieldErrors<ResumeSectionFormValues>, path: string[]): string | undefined {
  let current: unknown = errors;
  for (const key of path) {
    if (!current || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[key];
  }
  if (current && typeof current === "object" && "message" in current) {
    const message = (current as { message?: unknown }).message;
    return typeof message === "string" ? message : undefined;
  }
  return undefined;
}

function defaultsFor(type: ResumeSectionTypeValue, section: ResumeSectionItem | null): ResumeSectionFormValues {
  if (section) {
    return {
      type: section.type,
      title: section.title,
      content: section.content,
      sortOrder: section.sortOrder,
      visible: section.visible,
    };
  }

  return {
    type,
    title: RESUME_SECTION_LABELS[type],
    content: defaultResumeSectionContent(type),
    sortOrder: 999,
    visible: true,
  };
}

function SectionForm({
  resumeId,
  versionId,
  section,
  type,
  onDone,
}: {
  resumeId: string;
  versionId: string;
  section: ResumeSectionItem | null;
  type: ResumeSectionTypeValue;
  onDone: () => void;
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ResumeSectionFormValues>({
    resolver: zodResolver(resumeSectionCreateSchema),
    defaultValues: defaultsFor(type, section),
  });
  const fieldsConfig = ITEM_FIELDS[type];
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "content.items" as never,
  });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async (input) => {
    setFormError(null);
    const result = await saveResumeSectionAction(
      resumeId,
      versionId,
      section?.id ?? null,
      input,
    );
    if (!result.ok) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }
    toast.success(section ? "Section updated." : "Section added.");
    onDone();
    router.refresh();
  });

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="space-y-4 rounded-md border border-border bg-muted/30 p-4"
    >
      <FormError message={formError} />

      <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto]">
        <FormField label="Section type" htmlFor="resume-section-type">
          <Select
            id="resume-section-type"
            disabled={Boolean(section)}
            {...form.register("type", {
              onChange: () => {
                const nextType = form.getValues("type") as ResumeSectionTypeValue;
                form.setValue("content", defaultResumeSectionContent(nextType));
              },
            })}
          >
            {RESUME_SECTION_TYPES.map((item) => (
              <option key={item} value={item}>
                {RESUME_SECTION_LABELS[item]}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label="Display title" htmlFor="resume-section-title" error={errors.title?.message}>
          <Input id="resume-section-title" {...form.register("title")} />
        </FormField>
        <label className="flex items-end gap-2 pb-2 text-sm">
          <Checkbox {...form.register("visible")} />
          Visible
        </label>
      </div>

      {(type === "SUMMARY" || type === "CUSTOM") ? (
        <FormField
          label={type === "SUMMARY" ? "Professional summary" : "Custom content"}
          htmlFor="resume-section-text"
          error={nestedError(errors, ["content", "text"])}
        >
          <Textarea
            id="resume-section-text"
            rows={5}
            {...form.register("content.text" as never)}
          />
        </FormField>
      ) : (
        <div className="space-y-4">
          {fields.map((field, index) => (
            <div key={field.id} className="space-y-3 rounded-md border border-border bg-card p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Entry {index + 1}</p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => remove(index)}
                  disabled={fields.length <= 1}
                >
                  Remove entry
                </Button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {fieldsConfig.map((item) => {
                  const name = `content.items.${index}.${item.name}`;
                  const error = nestedError(errors, ["content", "items", String(index), item.name]);
                  const id = `${resumeId}-${index}-${item.name}`;

                  if (item.kind === "checkbox") {
                    return (
                      <label key={item.name} className="flex items-center gap-2 text-sm">
                        <Checkbox id={id} {...form.register(name as never)} />
                        {item.label}
                      </label>
                    );
                  }

                  if (item.kind === "bullets" || item.kind === "textarea") {
                    return (
                      <FormField key={item.name} label={item.label} htmlFor={id} error={error} className="sm:col-span-2">
                        <Textarea id={id} rows={4} {...form.register(name as never)} />
                      </FormField>
                    );
                  }

                  return (
                    <FormField key={item.name} label={item.label} htmlFor={id} error={error}>
                      <Input
                        id={id}
                        type={item.kind === "date" ? "date" : item.kind === "url" ? "url" : "text"}
                        {...form.register(name as never)}
                      />
                    </FormField>
                  );
                })}
              </div>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => append({} as never)}
            disabled={fields.length >= 20}
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
            Add entry
          </Button>
        </div>
      )}

      <FormActions
        saveLabel={section ? "Save section" : "Add section"}
        pending={form.formState.isSubmitting}
        onCancel={onDone}
      />
    </form>
  );
}

export function SectionEditor({
  resumeId,
  versionId,
  sections,
  canEdit,
}: {
  resumeId: string;
  versionId: string;
  sections: ResumeSectionItem[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [active, setActive] = useState<ResumeSectionItem | "new" | null>(null);
  const [newType, setNewType] = useState<ResumeSectionTypeValue>("SUMMARY");
  const [pending, startTransition] = useTransition();

  const move = (index: number, direction: -1 | 1) => {
    const next = [...sections];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target]!, next[index]!];
    const ordered = next.map((section, position) => ({
      id: section.id,
      sortOrder: position * 10,
    }));

    startTransition(async () => {
      const result = await reorderResumeSectionsAction(resumeId, versionId, ordered);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      router.refresh();
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Resume sections</h2>
          <p className="text-sm text-muted-foreground">
            Reorder, hide, or edit each section. Manual edits stay version-specific.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select
            aria-label="Section type to add"
            value={newType}
            disabled={!canEdit}
            onChange={(event) => setNewType(event.target.value as ResumeSectionTypeValue)}
          >
            {RESUME_SECTION_TYPES.map((item) => (
              <option key={item} value={item}>
                {RESUME_SECTION_LABELS[item]}
              </option>
            ))}
          </Select>
          <Button
            type="button"
            size="sm"
            disabled={!canEdit}
            onClick={() => {
              setNewType(newType);
              setActive("new");
            }}
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
            Add section
          </Button>
        </div>
      </div>

      {active ? (
        <SectionForm
          key={active === "new" ? `new-${newType}` : active.id}
          resumeId={resumeId}
          versionId={versionId}
          section={active === "new" ? null : active}
          type={active === "new" ? newType : active.type}
          onDone={() => setActive(null)}
        />
      ) : null}

      {sections.length === 0 ? (
        <p className="rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          No sections yet. Add a summary or start from your profile.
        </p>
      ) : (
        <ul className="space-y-3">
          {sections.map((section, index) => (
            <li
              key={section.id}
              className="flex flex-wrap items-start justify-between gap-3 rounded-md border border-border bg-card p-4"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-medium">{section.title}</h3>
                  <Badge variant="outline">{section.typeLabel}</Badge>
                  <Badge variant="secondary">{section.sourceLabel}</Badge>
                  {!section.visible ? <Badge variant="warning">Hidden</Badge> : null}
                </div>
                <p className="text-xs text-muted-foreground">
                  {section.content.items?.length ?? 1} entries · Order {section.sortOrder}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Move ${section.title} up`}
                  disabled={!canEdit || pending || index === 0}
                  onClick={() => move(index, -1)}
                >
                  <ArrowUp aria-hidden="true" className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Move ${section.title} down`}
                  disabled={!canEdit || pending || index === sections.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <ArrowDown aria-hidden="true" className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={section.visible ? `Hide ${section.title}` : `Show ${section.title}`}
                  disabled={!canEdit}
                  onClick={() =>
                    startTransition(async () => {
                      const result = await saveResumeSectionAction(resumeId, versionId, section.id, {
                        visible: !section.visible,
                      });
                      if (!result.ok) {
                        toast.error(result.error);
                        return;
                      }
                      router.refresh();
                    })
                  }
                >
                  {section.visible ? (
                    <Eye aria-hidden="true" className="h-4 w-4" />
                  ) : (
                    <EyeOff aria-hidden="true" className="h-4 w-4" />
                  )}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={!canEdit}
                  onClick={() => setActive(section)}
                >
                  Edit
                </Button>
                {canEdit ? (
                  <DeleteButton
                    onDelete={() =>
                      deleteResumeSectionAction(resumeId, versionId, section.id)
                    }
                    confirmMessage={`Delete the ${section.title} section?`}
                    successMessage="Section deleted."
                    label="Delete"
                  />
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
