import { z } from "zod";
import {
  RESUME_ORDERS,
  RESUME_SECTION_TYPES,
  RESUME_SORTS,
  RESUME_TEMPLATE_KEYS,
  RESUME_VERSION_STATUSES,
  type ResumeSectionTypeValue,
} from "@/features/resume/constants";

const requiredText = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required`).max(max);
const optionalText = (max: number) => z.string().trim().max(max);
const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date in YYYY-MM-DD format");
const dateValue = z.union([dateOnly, z.literal("")]);
const urlValue = z.union([z.string().trim().url("Enter a valid URL").max(2048), z.literal("")]);
const bulletsValue = z.string().trim().max(4000);
const sortOrderValue = z.number().int().min(0).max(9999);

function addDateOrderIssue(
  start: string,
  end: string,
  ctx: z.RefinementCtx,
  path: PropertyKey[],
): void {
  if (start && end && end < start) {
    ctx.addIssue({
      code: "custom",
      path,
      message: "End date must be on or after the start date",
    });
  }
}

export const sourceSchema = z.object({
  kind: z.enum(["profile", "manual"]),
  key: z.string().trim().max(100).optional(),
  fingerprint: z.string().trim().max(64).optional(),
});

export const summaryContentSchema = z.object({
  text: requiredText("Summary", 4000),
  source: sourceSchema.optional(),
});

const experienceItemSchema = z
  .object({
    company: requiredText("Company", 255),
    title: requiredText("Title", 255),
    location: optionalText(255),
    startDate: dateValue,
    endDate: dateValue,
    current: z.boolean(),
    bullets: bulletsValue,
  })
  .superRefine((value, ctx) => {
    if (value.current && value.endDate) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Clear the end date for a current role",
      });
    }
    addDateOrderIssue(value.startDate, value.endDate, ctx, ["endDate"]);
  });

const educationItemSchema = z
  .object({
    institution: requiredText("Institution", 255),
    degree: optionalText(255),
    fieldOfStudy: optionalText(255),
    startDate: dateValue,
    endDate: dateValue,
    current: z.boolean(),
    grade: optionalText(100),
    description: optionalText(4000),
  })
  .superRefine((value, ctx) => {
    if (value.current && value.endDate) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Clear the end date for current education",
      });
    }
    addDateOrderIssue(value.startDate, value.endDate, ctx, ["endDate"]);
  });

const projectItemSchema = z
  .object({
    name: requiredText("Project name", 255),
    role: optionalText(255),
    techStack: optionalText(1000),
    url: urlValue,
    repoUrl: urlValue,
    startDate: dateValue,
    endDate: dateValue,
    description: optionalText(4000),
    bullets: bulletsValue,
  })
  .superRefine((value, ctx) => addDateOrderIssue(value.startDate, value.endDate, ctx, ["endDate"]));

const skillItemSchema = z.object({
  name: requiredText("Skill", 120),
  category: optionalText(120),
  level: optionalText(100),
});

const certificationItemSchema = z
  .object({
    name: requiredText("Certification", 255),
    issuer: optionalText(255),
    issuedAt: dateValue,
    expiresAt: dateValue,
    credentialId: optionalText(255),
    credentialUrl: urlValue,
  })
  .superRefine((value, ctx) =>
    addDateOrderIssue(value.issuedAt, value.expiresAt, ctx, ["expiresAt"]),
  );

const awardItemSchema = z.object({
  name: requiredText("Award", 255),
  issuer: optionalText(255),
  date: dateValue,
  detail: optionalText(2000),
  url: urlValue,
});

const publicationItemSchema = z.object({
  title: requiredText("Publication title", 255),
  venue: optionalText(255),
  date: dateValue,
  detail: optionalText(2000),
  url: urlValue,
});

const languageItemSchema = z.object({
  language: requiredText("Language", 120),
  proficiency: optionalText(120),
});

const linkItemSchema = z.object({
  label: requiredText("Link label", 120),
  url: z.string().trim().url("Enter a valid URL").max(2048),
});

export const resumeSectionContentSchemas: Record<ResumeSectionTypeValue, z.ZodTypeAny> = {
  SUMMARY: summaryContentSchema,
  EXPERIENCE: z.object({ items: z.array(experienceItemSchema).min(1).max(30), source: sourceSchema.optional() }),
  EDUCATION: z.object({ items: z.array(educationItemSchema).min(1).max(30), source: sourceSchema.optional() }),
  PROJECTS: z.object({ items: z.array(projectItemSchema).min(1).max(30), source: sourceSchema.optional() }),
  SKILLS: z.object({ items: z.array(skillItemSchema).min(1).max(60), source: sourceSchema.optional() }),
  CERTIFICATIONS: z.object({
    items: z.array(certificationItemSchema).min(1).max(30),
    source: sourceSchema.optional(),
  }),
  AWARDS: z.object({ items: z.array(awardItemSchema).min(1).max(30), source: sourceSchema.optional() }),
  PUBLICATIONS: z.object({
    items: z.array(publicationItemSchema).min(1).max(30),
    source: sourceSchema.optional(),
  }),
  LANGUAGES: z.object({ items: z.array(languageItemSchema).min(1).max(30), source: sourceSchema.optional() }),
  LINKS: z.object({ items: z.array(linkItemSchema).min(1).max(20), source: sourceSchema.optional() }),
  CUSTOM: z.object({ text: requiredText("Custom section content", 4000), source: sourceSchema.optional() }),
};

const contentValue = z.union([z.string(), z.boolean()]);

export const resumeSectionContentInputSchema = z.object({
  text: optionalText(8000).optional(),
  items: z.array(z.record(z.string(), contentValue)).max(60).optional(),
  source: sourceSchema.optional(),
});

export type ResumeSectionContentInput = z.infer<typeof resumeSectionContentInputSchema>;

function validateContent(
  type: ResumeSectionTypeValue,
  content: ResumeSectionContentInput,
  ctx: z.RefinementCtx,
  path: PropertyKey[] = ["content"],
): void {
  const parsed = resumeSectionContentSchemas[type].safeParse(content);
  if (parsed.success) return;

  for (const issue of parsed.error.issues) {
    ctx.addIssue({
      code: "custom",
      path: [...path, ...issue.path],
      message: issue.message,
    });
  }
}

export const resumeSectionCreateSchema = z
  .object({
    type: z.enum(RESUME_SECTION_TYPES),
    title: optionalText(255).optional(),
    content: resumeSectionContentInputSchema,
    sortOrder: sortOrderValue,
    visible: z.boolean(),
  })
  .superRefine((value, ctx) => validateContent(value.type, value.content, ctx));

export const resumeSectionUpdateSchema = z
  .object({
    type: z.enum(RESUME_SECTION_TYPES).optional(),
    title: optionalText(255).optional(),
    content: resumeSectionContentInputSchema.optional(),
    sortOrder: sortOrderValue.optional(),
    visible: z.boolean().optional(),
  })
  .superRefine((value, ctx) => {
    if (Object.keys(value).length === 0) {
      ctx.addIssue({ code: "custom", path: ["body"], message: "No fields were provided to update." });
      return;
    }
    if (value.type && value.content) validateContent(value.type, value.content, ctx);
  });

export const sectionReorderSchema = z
  .array(
    z.object({
      id: z.string().uuid(),
      sortOrder: sortOrderValue,
    }),
  )
  .min(1)
  .max(100);

export const createResumeSchema = z.object({
  name: requiredText("Resume name", 255),
  templateKey: z.enum(RESUME_TEMPLATE_KEYS),
  startFromProfile: z.boolean(),
  isDefault: z.boolean(),
});

export const updateResumeSchema = z
  .object({
    name: requiredText("Resume name", 255).optional(),
    templateKey: z.enum(RESUME_TEMPLATE_KEYS).optional(),
    isDefault: z.boolean().optional(),
  })
  .superRefine((value, ctx) => {
    if (Object.keys(value).length === 0) {
      ctx.addIssue({ code: "custom", path: ["body"], message: "No fields were provided to update." });
    }
  });

export const versionCreateSchema = z.object({
  label: optionalText(255).optional(),
  status: z.enum(["DRAFT", "ACTIVE"]),
});

export const versionDuplicateSchema = z
  .object({
    label: optionalText(255).optional(),
  })
  .default({});

export const versionUpdateSchema = z
  .object({
    label: optionalText(255).optional(),
  })
  .superRefine((value, ctx) => {
    if (Object.keys(value).length === 0) {
      ctx.addIssue({ code: "custom", path: ["body"], message: "No fields were provided to update." });
    }
  });

export const versionStatusSchema = z.object({
  status: z.enum(RESUME_VERSION_STATUSES),
});

export const resumeListQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  sort: z.enum(RESUME_SORTS).optional(),
  order: z.enum(RESUME_ORDERS).optional(),
  page: z.coerce.number().int().min(1).max(10000).optional(),
});

export const exportRequestSchema = z.object({
  format: z.literal("PDF"),
});

export const uuidSchema = z.string().uuid();

export function defaultResumeSectionContent(type: ResumeSectionTypeValue): ResumeSectionContentInput {
  if (type === "SUMMARY" || type === "CUSTOM") return { text: "" };
  return { items: [{}] };
}

export type CreateResumeValues = z.infer<typeof createResumeSchema>;
export type UpdateResumeValues = z.infer<typeof updateResumeSchema>;
export type VersionCreateValues = z.infer<typeof versionCreateSchema>;
export type VersionDuplicateValues = z.infer<typeof versionDuplicateSchema>;
export type VersionUpdateValues = z.infer<typeof versionUpdateSchema>;
export type VersionStatusValues = z.infer<typeof versionStatusSchema>;
export type ResumeSectionFormValues = z.infer<typeof resumeSectionCreateSchema>;
export type ResumeSectionUpdateValues = z.infer<typeof resumeSectionUpdateSchema>;
export type SectionReorderInput = z.infer<typeof sectionReorderSchema>;
export type ResumeListQueryInput = z.infer<typeof resumeListQuerySchema>;
