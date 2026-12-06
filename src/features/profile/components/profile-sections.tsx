"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { DeleteButton } from "@/components/ui/delete-button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { EMPLOYMENT_TYPES } from "@/features/profile/constants";
import { joinList } from "@/features/profile/format";
import {
  certificationFormSchema,
  educationFormSchema,
  experienceFormSchema,
  profileLinkFormSchema,
  profileSkillFormSchema,
  projectFormSchema,
  type CertificationFormValues,
  type EducationFormValues,
  type ExperienceFormValues,
  type ProfileLinkFormValues,
  type ProfileSkillFormValues,
  type ProjectFormValues,
} from "@/features/profile/schemas";
import {
  deleteCertificationAction,
  deleteEducationAction,
  deleteExperienceAction,
  deleteProfileLinkAction,
  deleteProjectAction,
  removeProfileSkillAction,
  saveCertificationAction,
  saveEducationAction,
  saveExperienceAction,
  saveProfileLinkAction,
  saveProfileSkillAction,
  saveProjectAction,
} from "@/features/profile/profile-actions";
import type {
  CertificationItem,
  EducationItem,
  ExperienceItem,
  ProfileLinkItem,
  ProfileSkillItem,
  ProjectItem,
} from "@/features/profile/types";
import { humanizeEnum } from "@/lib/format";
import {
  FormActions,
  FormError,
  ItemActions,
  SectionCard,
} from "@/features/profile/components/profile-form-ui";

// ---------------------------------------------------------------------------
// Education
// ---------------------------------------------------------------------------

function educationDefaults(item: EducationItem | null): EducationFormValues {
  return {
    institution: item?.institution ?? "",
    degree: item?.degree ?? "",
    fieldOfStudy: item?.fieldOfStudy ?? "",
    startDate: item?.startDate ?? "",
    endDate: item?.endDate ?? "",
    current: item?.current ?? false,
    grade: item?.grade ?? "",
    description: item?.description ?? "",
    sortOrder: item ? String(item.sortOrder) : "0",
  };
}

function EducationForm({ item, onDone }: { item: EducationItem | null; onDone: () => void }) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<EducationFormValues>({
    resolver: zodResolver(educationFormSchema),
    defaultValues: educationDefaults(item),
  });
  const isCurrent = form.watch("current");

  useEffect(() => {
    if (isCurrent) form.setValue("endDate", "");
  }, [isCurrent, form]);

  const onSubmit = form.handleSubmit(async (input) => {
    setFormError(null);
    const result = await saveEducationAction(item?.id ?? null, input);
    if (!result.ok) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }
    toast.success(item ? "Education updated." : "Education added.");
    onDone();
    router.refresh();
  });

  const errors = form.formState.errors;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4 rounded-md border border-border bg-muted/30 p-4">
      <FormError message={formError} />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Institution" htmlFor="edu-institution" error={errors.institution?.message}>
          <Input id="edu-institution" {...form.register("institution")} />
        </FormField>
        <FormField label="Degree" htmlFor="edu-degree" error={errors.degree?.message}>
          <Input id="edu-degree" {...form.register("degree")} />
        </FormField>
        <FormField label="Field of study" htmlFor="edu-field" error={errors.fieldOfStudy?.message}>
          <Input id="edu-field" {...form.register("fieldOfStudy")} />
        </FormField>
        <FormField label="Grade" htmlFor="edu-grade" error={errors.grade?.message}>
          <Input id="edu-grade" {...form.register("grade")} />
        </FormField>
        <FormField label="Start date" htmlFor="edu-start" error={errors.startDate?.message}>
          <Input id="edu-start" type="date" {...form.register("startDate")} />
        </FormField>
        <FormField label="End date" htmlFor="edu-end" error={errors.endDate?.message}>
          <Input id="edu-end" type="date" disabled={isCurrent} {...form.register("endDate")} />
        </FormField>
        <FormField label="Sort order" htmlFor="edu-sort" error={errors.sortOrder?.message}>
          <Input id="edu-sort" type="number" step={1} {...form.register("sortOrder")} />
        </FormField>
        <label className="flex items-end gap-2 pb-2 text-sm">
          <Checkbox {...form.register("current")} />
          This is current
        </label>
        <FormField
          label="Description"
          htmlFor="edu-description"
          error={errors.description?.message}
          className="sm:col-span-2"
        >
          <Textarea id="edu-description" rows={3} {...form.register("description")} />
        </FormField>
      </div>
      <FormActions
        saveLabel={item ? "Save changes" : "Add education"}
        pending={form.formState.isSubmitting}
        onCancel={onDone}
      />
    </form>
  );
}

export function EducationSection({ items }: { items: EducationItem[] }) {
  const [active, setActive] = useState<EducationItem | "new" | null>(null);

  return (
    <SectionCard
      title="Education"
      description="Degrees, bootcamps, and coursework you have completed."
      count={items.length}
      addLabel="Add education"
      onAdd={() => setActive("new")}
    >
      {active ? (
        <EducationForm item={active === "new" ? null : active} onDone={() => setActive(null)} />
      ) : null}
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No education entries yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div className="min-w-0 space-y-1">
                <p className="font-medium">{item.institution}</p>
                <p className="text-sm text-muted-foreground">
                  {[item.degree, item.fieldOfStudy].filter(Boolean).join(" · ") || "Details not specified"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {item.startDateLabel} — {item.endDateLabel}
                </p>
              </div>
              <ItemActions
                onEdit={() => setActive(item)}
                onDelete={() => deleteEducationAction(item.id)}
                confirmMessage={`Delete ${item.institution} from your profile?`}
                successMessage="Education removed."
              />
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}

// ---------------------------------------------------------------------------
// Experience
// ---------------------------------------------------------------------------

function experienceDefaults(item: ExperienceItem | null): ExperienceFormValues {
  return {
    company: item?.company ?? "",
    title: item?.title ?? "",
    employmentType: item?.employmentType ?? "FULL_TIME",
    location: item?.location ?? "",
    startDate: item?.startDate ?? "",
    endDate: item?.endDate ?? "",
    current: item?.current ?? false,
    description: item?.description ?? "",
    sortOrder: item ? String(item.sortOrder) : "0",
  };
}

function ExperienceForm({ item, onDone }: { item: ExperienceItem | null; onDone: () => void }) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ExperienceFormValues>({
    resolver: zodResolver(experienceFormSchema),
    defaultValues: experienceDefaults(item),
  });
  const isCurrent = form.watch("current");

  useEffect(() => {
    if (isCurrent) form.setValue("endDate", "");
  }, [isCurrent, form]);

  const onSubmit = form.handleSubmit(async (input) => {
    setFormError(null);
    const result = await saveExperienceAction(item?.id ?? null, input);
    if (!result.ok) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }
    toast.success(item ? "Experience updated." : "Experience added.");
    onDone();
    router.refresh();
  });

  const errors = form.formState.errors;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4 rounded-md border border-border bg-muted/30 p-4">
      <FormError message={formError} />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Company" htmlFor="exp-company" error={errors.company?.message}>
          <Input id="exp-company" {...form.register("company")} />
        </FormField>
        <FormField label="Title" htmlFor="exp-title" error={errors.title?.message}>
          <Input id="exp-title" {...form.register("title")} />
        </FormField>
        <FormField label="Employment type" htmlFor="exp-type" error={errors.employmentType?.message}>
          <Select id="exp-type" {...form.register("employmentType")}>
            {EMPLOYMENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {humanizeEnum(type)}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label="Location" htmlFor="exp-location" error={errors.location?.message}>
          <Input id="exp-location" {...form.register("location")} />
        </FormField>
        <FormField label="Start date" htmlFor="exp-start" error={errors.startDate?.message}>
          <Input id="exp-start" type="date" {...form.register("startDate")} />
        </FormField>
        <FormField label="End date" htmlFor="exp-end" error={errors.endDate?.message}>
          <Input id="exp-end" type="date" disabled={isCurrent} {...form.register("endDate")} />
        </FormField>
        <FormField label="Sort order" htmlFor="exp-sort" error={errors.sortOrder?.message}>
          <Input id="exp-sort" type="number" step={1} {...form.register("sortOrder")} />
        </FormField>
        <label className="flex items-end gap-2 pb-2 text-sm">
          <Checkbox {...form.register("current")} />
          This is current
        </label>
        <FormField
          label="Description"
          htmlFor="exp-description"
          error={errors.description?.message}
          className="sm:col-span-2"
        >
          <Textarea id="exp-description" rows={3} {...form.register("description")} />
        </FormField>
      </div>
      <FormActions
        saveLabel={item ? "Save changes" : "Add experience"}
        pending={form.formState.isSubmitting}
        onCancel={onDone}
      />
    </form>
  );
}

export function ExperienceSection({ items }: { items: ExperienceItem[] }) {
  const [active, setActive] = useState<ExperienceItem | "new" | null>(null);

  return (
    <SectionCard
      title="Experience"
      description="Roles, internships, and work you have actually done."
      count={items.length}
      addLabel="Add experience"
      onAdd={() => setActive("new")}
    >
      {active ? (
        <ExperienceForm item={active === "new" ? null : active} onDone={() => setActive(null)} />
      ) : null}
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No experience entries yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div className="min-w-0 space-y-1">
                <p className="font-medium">{item.title} at {item.company}</p>
                <p className="text-sm text-muted-foreground">{item.employmentTypeLabel}</p>
                <p className="text-xs text-muted-foreground">
                  {item.startDateLabel} — {item.endDateLabel}
                </p>
              </div>
              <ItemActions
                onEdit={() => setActive(item)}
                onDelete={() => deleteExperienceAction(item.id)}
                confirmMessage={`Delete ${item.title} at ${item.company} from your profile?`}
                successMessage="Experience removed."
              />
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------

function projectDefaults(item: ProjectItem | null): ProjectFormValues {
  return {
    name: item?.name ?? "",
    description: item?.description ?? "",
    role: item?.role ?? "",
    techStack: joinList(item?.techStack),
    url: item?.url ?? "",
    repoUrl: item?.repoUrl ?? "",
    startDate: item?.startDate ?? "",
    endDate: item?.endDate ?? "",
    sortOrder: item ? String(item.sortOrder) : "0",
  };
}

function ProjectForm({ item, onDone }: { item: ProjectItem | null; onDone: () => void }) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    defaultValues: projectDefaults(item),
  });

  const onSubmit = form.handleSubmit(async (input) => {
    setFormError(null);
    const result = await saveProjectAction(item?.id ?? null, input);
    if (!result.ok) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }
    toast.success(item ? "Project updated." : "Project added.");
    onDone();
    router.refresh();
  });

  const errors = form.formState.errors;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4 rounded-md border border-border bg-muted/30 p-4">
      <FormError message={formError} />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Project name" htmlFor="project-name" error={errors.name?.message}>
          <Input id="project-name" {...form.register("name")} />
        </FormField>
        <FormField label="Your role" htmlFor="project-role" error={errors.role?.message}>
          <Input id="project-role" {...form.register("role")} />
        </FormField>
        <FormField
          label="Tech stack"
          htmlFor="project-tech"
          error={errors.techStack?.message}
          hint="Separate items with commas."
          className="sm:col-span-2"
        >
          <Input id="project-tech" placeholder="Next.js, PostgreSQL, Prisma" {...form.register("techStack")} />
        </FormField>
        <FormField label="Project URL" htmlFor="project-url" error={errors.url?.message}>
          <Input id="project-url" type="url" placeholder="https://..." {...form.register("url")} />
        </FormField>
        <FormField label="Repository URL" htmlFor="project-repo" error={errors.repoUrl?.message}>
          <Input id="project-repo" type="url" placeholder="https://..." {...form.register("repoUrl")} />
        </FormField>
        <FormField label="Start date" htmlFor="project-start" error={errors.startDate?.message}>
          <Input id="project-start" type="date" {...form.register("startDate")} />
        </FormField>
        <FormField label="End date" htmlFor="project-end" error={errors.endDate?.message}>
          <Input id="project-end" type="date" {...form.register("endDate")} />
        </FormField>
        <FormField label="Sort order" htmlFor="project-sort" error={errors.sortOrder?.message}>
          <Input id="project-sort" type="number" step={1} {...form.register("sortOrder")} />
        </FormField>
        <FormField
          label="Description"
          htmlFor="project-description"
          error={errors.description?.message}
          className="sm:col-span-2"
        >
          <Textarea id="project-description" rows={3} {...form.register("description")} />
        </FormField>
      </div>
      <FormActions
        saveLabel={item ? "Save changes" : "Add project"}
        pending={form.formState.isSubmitting}
        onCancel={onDone}
      />
    </form>
  );
}

export function ProjectSection({ items }: { items: ProjectItem[] }) {
  const [active, setActive] = useState<ProjectItem | "new" | null>(null);

  return (
    <SectionCard
      title="Projects"
      description="Work you can explain and show, with the tools you used."
      count={items.length}
      addLabel="Add project"
      onAdd={() => setActive("new")}
    >
      {active ? (
        <ProjectForm item={active === "new" ? null : active} onDone={() => setActive(null)} />
      ) : null}
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No projects yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div className="min-w-0 space-y-1">
                <p className="font-medium">{item.name}</p>
                <p className="text-sm text-muted-foreground">
                  {item.techStack.length > 0 ? item.techStack.join(", ") : "Tech stack not specified"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {item.startDateLabel} — {item.endDateLabel}
                </p>
              </div>
              <ItemActions
                onEdit={() => setActive(item)}
                onDelete={() => deleteProjectAction(item.id)}
                confirmMessage={`Delete ${item.name} from your profile?`}
                successMessage="Project removed."
              />
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}

// ---------------------------------------------------------------------------
// Skills
// ---------------------------------------------------------------------------

function skillDefaults(item: ProfileSkillItem | null): ProfileSkillFormValues {
  return {
    name: item?.name ?? "",
    category: "",
    proficiencyLevel: item?.proficiencyLevel === null || item?.proficiencyLevel === undefined
      ? ""
      : String(item.proficiencyLevel),
    yearsOfExperience: item?.yearsOfExperience ?? "",
    sortOrder: item ? String(item.sortOrder) : "0",
  };
}

function SkillForm({ item, onDone }: { item: ProfileSkillItem | null; onDone: () => void }) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ProfileSkillFormValues>({
    resolver: zodResolver(profileSkillFormSchema),
    defaultValues: skillDefaults(item),
  });

  const onSubmit = form.handleSubmit(async (input) => {
    setFormError(null);
    const result = await saveProfileSkillAction(item?.skillId ?? null, input);
    if (!result.ok) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }
    toast.success(item ? "Skill updated." : "Skill added.");
    onDone();
    router.refresh();
  });

  const errors = form.formState.errors;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4 rounded-md border border-border bg-muted/30 p-4">
      <FormError message={formError} />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Skill" htmlFor="skill-name" error={errors.name?.message}>
          <Input
            id="skill-name"
            disabled={Boolean(item)}
            placeholder="TypeScript"
            {...form.register("name")}
          />
        </FormField>
        {item ? null : (
          <FormField label="Category" htmlFor="skill-category" error={errors.category?.message}>
            <Input id="skill-category" placeholder="Languages" {...form.register("category")} />
          </FormField>
        )}
        <FormField
          label="Proficiency (0–5)"
          htmlFor="skill-level"
          error={errors.proficiencyLevel?.message}
        >
          <Select id="skill-level" {...form.register("proficiencyLevel")}>
            <option value="">Not set</option>
            {[0, 1, 2, 3, 4, 5].map((level) => (
              <option key={level} value={String(level)}>
                {level}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField
          label="Years of experience"
          htmlFor="skill-years"
          error={errors.yearsOfExperience?.message}
        >
          <Input id="skill-years" inputMode="decimal" {...form.register("yearsOfExperience")} />
        </FormField>
        <FormField label="Sort order" htmlFor="skill-sort" error={errors.sortOrder?.message}>
          <Input id="skill-sort" type="number" step={1} {...form.register("sortOrder")} />
        </FormField>
      </div>
      <FormActions
        saveLabel={item ? "Save changes" : "Add skill"}
        pending={form.formState.isSubmitting}
        onCancel={onDone}
      />
    </form>
  );
}

export function SkillSection({ items }: { items: ProfileSkillItem[] }) {
  const [active, setActive] = useState<ProfileSkillItem | "new" | null>(null);

  return (
    <SectionCard
      title="Skills"
      description="Skills you can support with real work or study."
      count={items.length}
      addLabel="Add skill"
      onAdd={() => setActive("new")}
    >
      {active ? (
        <SkillForm item={active === "new" ? null : active} onDone={() => setActive(null)} />
      ) : null}
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No skills yet.</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {items.map((item) => (
            <li
              key={item.skillId}
              className="flex items-center gap-2 rounded-full border border-border bg-muted/40 px-3 py-1 text-sm"
            >
              <span className="font-medium">{item.name}</span>
              {item.proficiencyLevel !== null ? (
                <span className="text-xs text-muted-foreground">Level {item.proficiencyLevel}</span>
              ) : null}
              <button
                type="button"
                className="text-xs text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => setActive(item)}
              >
                Edit
              </button>
              <DeleteButton
                onDelete={() => removeProfileSkillAction(item.skillId)}
                confirmMessage={`Remove ${item.name} from your profile?`}
                successMessage="Skill removed."
                label="Remove"
              />
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}

// ---------------------------------------------------------------------------
// Certifications
// ---------------------------------------------------------------------------

function certificationDefaults(item: CertificationItem | null): CertificationFormValues {
  return {
    name: item?.name ?? "",
    issuer: item?.issuer ?? "",
    issuedAt: item?.issuedAt ?? "",
    expiresAt: item?.expiresAt ?? "",
    credentialId: item?.credentialId ?? "",
    credentialUrl: item?.credentialUrl ?? "",
    sortOrder: item ? String(item.sortOrder) : "0",
  };
}

function CertificationForm({ item, onDone }: { item: CertificationItem | null; onDone: () => void }) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<CertificationFormValues>({
    resolver: zodResolver(certificationFormSchema),
    defaultValues: certificationDefaults(item),
  });

  const onSubmit = form.handleSubmit(async (input) => {
    setFormError(null);
    const result = await saveCertificationAction(item?.id ?? null, input);
    if (!result.ok) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }
    toast.success(item ? "Certification updated." : "Certification added.");
    onDone();
    router.refresh();
  });

  const errors = form.formState.errors;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4 rounded-md border border-border bg-muted/30 p-4">
      <FormError message={formError} />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Certification" htmlFor="cert-name" error={errors.name?.message}>
          <Input id="cert-name" {...form.register("name")} />
        </FormField>
        <FormField label="Issuer" htmlFor="cert-issuer" error={errors.issuer?.message}>
          <Input id="cert-issuer" {...form.register("issuer")} />
        </FormField>
        <FormField label="Issued" htmlFor="cert-issued" error={errors.issuedAt?.message}>
          <Input id="cert-issued" type="date" {...form.register("issuedAt")} />
        </FormField>
        <FormField label="Expires" htmlFor="cert-expires" error={errors.expiresAt?.message}>
          <Input id="cert-expires" type="date" {...form.register("expiresAt")} />
        </FormField>
        <FormField label="Credential ID" htmlFor="cert-credential" error={errors.credentialId?.message}>
          <Input id="cert-credential" {...form.register("credentialId")} />
        </FormField>
        <FormField label="Credential URL" htmlFor="cert-url" error={errors.credentialUrl?.message}>
          <Input id="cert-url" type="url" placeholder="https://..." {...form.register("credentialUrl")} />
        </FormField>
        <FormField label="Sort order" htmlFor="cert-sort" error={errors.sortOrder?.message}>
          <Input id="cert-sort" type="number" step={1} {...form.register("sortOrder")} />
        </FormField>
      </div>
      <FormActions
        saveLabel={item ? "Save changes" : "Add certification"}
        pending={form.formState.isSubmitting}
        onCancel={onDone}
      />
    </form>
  );
}

export function CertificationSection({ items }: { items: CertificationItem[] }) {
  const [active, setActive] = useState<CertificationItem | "new" | null>(null);

  return (
    <SectionCard
      title="Certifications"
      description="Credentials you have earned, with issuing details."
      count={items.length}
      addLabel="Add certification"
      onAdd={() => setActive("new")}
    >
      {active ? (
        <CertificationForm item={active === "new" ? null : active} onDone={() => setActive(null)} />
      ) : null}
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No certifications yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div className="min-w-0 space-y-1">
                <p className="font-medium">{item.name}</p>
                <p className="text-sm text-muted-foreground">{item.issuer ?? "Issuer not specified"}</p>
                <p className="text-xs text-muted-foreground">
                  Issued {item.issuedLabel} · Expires {item.expiresLabel}
                </p>
              </div>
              <ItemActions
                onEdit={() => setActive(item)}
                onDelete={() => deleteCertificationAction(item.id)}
                confirmMessage={`Delete ${item.name} from your profile?`}
                successMessage="Certification removed."
              />
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}

// ---------------------------------------------------------------------------
// Links
// ---------------------------------------------------------------------------

function linkDefaults(item: ProfileLinkItem | null): ProfileLinkFormValues {
  return {
    label: item?.label ?? "",
    url: item?.url ?? "",
    type: item?.type ?? "",
    isPublic: item?.isPublic ?? true,
    sortOrder: item ? String(item.sortOrder) : "0",
  };
}

function LinkForm({ item, onDone }: { item: ProfileLinkItem | null; onDone: () => void }) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ProfileLinkFormValues>({
    resolver: zodResolver(profileLinkFormSchema),
    defaultValues: linkDefaults(item),
  });

  const onSubmit = form.handleSubmit(async (input) => {
    setFormError(null);
    const result = await saveProfileLinkAction(item?.id ?? null, input);
    if (!result.ok) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }
    toast.success(item ? "Link updated." : "Link added.");
    onDone();
    router.refresh();
  });

  const errors = form.formState.errors;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4 rounded-md border border-border bg-muted/30 p-4">
      <FormError message={formError} />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Label" htmlFor="link-label" error={errors.label?.message}>
          <Input id="link-label" placeholder="Portfolio" {...form.register("label")} />
        </FormField>
        <FormField label="Type" htmlFor="link-type" error={errors.type?.message}>
          <Input id="link-type" placeholder="Portfolio" {...form.register("type")} />
        </FormField>
        <FormField label="URL" htmlFor="link-url" error={errors.url?.message} className="sm:col-span-2">
          <Input id="link-url" type="url" placeholder="https://..." {...form.register("url")} />
        </FormField>
        <FormField label="Sort order" htmlFor="link-sort" error={errors.sortOrder?.message}>
          <Input id="link-sort" type="number" step={1} {...form.register("sortOrder")} />
        </FormField>
        <label className="flex items-end gap-2 pb-2 text-sm">
          <Checkbox {...form.register("isPublic")} />
          Include in shareable views
        </label>
      </div>
      <FormActions
        saveLabel={item ? "Save changes" : "Add link"}
        pending={form.formState.isSubmitting}
        onCancel={onDone}
      />
    </form>
  );
}

export function LinkSection({ items }: { items: ProfileLinkItem[] }) {
  const [active, setActive] = useState<ProfileLinkItem | "new" | null>(null);

  return (
    <SectionCard
      title="Links"
      description="Portfolio, GitHub, LinkedIn, and other public profiles."
      count={items.length}
      addLabel="Add link"
      onAdd={() => setActive("new")}
    >
      {active ? (
        <LinkForm item={active === "new" ? null : active} onDone={() => setActive(null)} />
      ) : null}
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No links yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div className="min-w-0 space-y-1">
                <p className="font-medium">{item.label}</p>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="block truncate text-sm text-primary hover:underline"
                >
                  {item.url}
                </a>
              </div>
              <ItemActions
                onEdit={() => setActive(item)}
                onDelete={() => deleteProfileLinkAction(item.id)}
                confirmMessage={`Delete ${item.label} from your profile?`}
                successMessage="Link removed."
              />
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
