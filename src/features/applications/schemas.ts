import { z } from "zod";
import {
  APPLICATION_ORDERS,
  APPLICATION_OUTCOMES,
  APPLICATION_SOURCES,
  APPLICATION_SORTS,
  APPLICATION_STAGES,
  APPLICATION_VIEWS,
} from "@/features/applications/constants";

const money = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/, "Use a positive amount with up to two decimal places")
  .max(16);

const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date in YYYY-MM-DD format");

const url = z.string().trim().url("Enter a valid URL").max(2048);

function salariesAreOrdered(input: { salaryMin?: string; salaryMax?: string }): boolean {
  const min = input.salaryMin?.trim();
  const max = input.salaryMax?.trim();

  if (!min || !max) return true;
  return Number(min) <= Number(max);
}

const salaryRefinement: { path: PropertyKey[]; message: string } = {
  path: ["salaryMax"],
  message: "Maximum salary must be greater than or equal to minimum salary",
};

const applicationFields = z.object({
  companyName: z.string().trim().min(1, "Company is required").max(255),
  title: z.string().trim().min(1, "Role title is required").max(255),
  stage: z.enum(APPLICATION_STAGES),
  source: z.enum(APPLICATION_SOURCES),
  appliedAt: z.union([dateOnly, z.literal("")]),
  location: z.string().trim().max(255),
  workMode: z.string().trim().max(100),
  salaryMin: z.union([money, z.literal("")]),
  salaryMax: z.union([money, z.literal("")]),
  currency: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{3}$/, "Use a three-letter currency code"),
  sourceUrl: z.union([url, z.literal("")]),
  description: z.string().trim().max(4000),
  outcome: z.enum(APPLICATION_OUTCOMES),
  priority: z.string().regex(/^-?\d{1,3}$/, "Use a whole number between -100 and 100"),
});

export const applicationFormSchema = applicationFields.refine(
  salariesAreOrdered,
  salaryRefinement,
);

export const applicationUpdateSchema = applicationFields
  .partial()
  .extend({ archived: z.boolean().optional() })
  .refine(salariesAreOrdered, salaryRefinement);

export const applicationListQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  stage: z.union([z.literal("ALL"), z.enum(APPLICATION_STAGES)]).optional(),
  view: z.enum(APPLICATION_VIEWS).optional(),
  sort: z.enum(APPLICATION_SORTS).optional(),
  order: z.enum(APPLICATION_ORDERS).optional(),
  page: z.coerce.number().int().min(1).max(10000).optional(),
});

export const applicationStageSchema = z.object({
  stage: z.enum(APPLICATION_STAGES),
});

export const applicationNoteSchema = z.object({
  note: z.string().trim().min(1, "Note cannot be empty").max(2000),
});

export const applicationIdSchema = z.string().uuid();

export type ApplicationFormValues = z.infer<typeof applicationFormSchema>;
export type ApplicationUpdateValues = z.infer<typeof applicationUpdateSchema>;
export type ApplicationListQueryInput = z.infer<typeof applicationListQuerySchema>;
export type ApplicationNoteValues = z.infer<typeof applicationNoteSchema>;
