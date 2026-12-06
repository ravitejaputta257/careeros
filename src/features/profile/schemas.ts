import { z } from "zod";
import {
  EMPLOYMENT_TYPES,
  PROFILE_PRIVACIES,
  TARGET_ROLE_ACTIVE_FILTERS,
  TARGET_ROLE_ORDERS,
  TARGET_ROLE_SORTS,
} from "@/features/profile/constants";

const requiredText = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required`).max(max);
const optionalText = (max: number) => z.string().trim().max(max);
const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date in YYYY-MM-DD format");
const dateValue = z.union([dateOnly, z.literal("")]);
const urlValue = z.union([
  z.string().trim().url("Enter a valid URL").max(2048),
  z.literal(""),
]);
const salary = z
  .string()
  .trim()
  .regex(/^\d{1,12}(\.\d{1,2})?$/, "Use a positive amount with up to two decimal places");
const years = z
  .string()
  .trim()
  .regex(/^\d{1,3}(\.\d{1,2})?$/, "Use a positive amount with up to two decimal places");
const salaryValue = z.union([salary, z.literal("")]);
const yearsValue = z.union([years, z.literal("")]);
const integerValue = z.string().trim().regex(/^-?\d{1,6}$/, "Use a whole number");
const levelValue = z.union([
  z.string().trim().regex(/^[0-5]$/, "Use a level from 0 to 5"),
  z.literal(""),
]);

function addDateOrderIssue(
  start: string,
  end: string,
  field: "endDate" | "expiresAt",
  ctx: z.RefinementCtx,
): void {
  if (start && end && end < start) {
    ctx.addIssue({
      code: "custom",
      path: [field],
      message: "End date must be on or after the start date",
    });
  }
}

export const profileFormSchema = z.object({
  headline: optionalText(255),
  summary: optionalText(4000),
  location: optionalText(255),
  website: urlValue,
  linkedinUrl: urlValue,
  githubUrl: urlValue,
  privacy: z.enum(PROFILE_PRIVACIES),
});

const educationFields = z.object({
  institution: requiredText("Institution", 255),
  degree: optionalText(255),
  fieldOfStudy: optionalText(255),
  startDate: dateValue,
  endDate: dateValue,
  current: z.boolean(),
  grade: optionalText(100),
  description: optionalText(4000),
  sortOrder: integerValue,
});

export const educationFormSchema = educationFields.superRefine((value, ctx) => {
    if (value.current && value.endDate) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Clear the end date for a current entry",
      });
    }
    addDateOrderIssue(value.startDate, value.endDate, "endDate", ctx);
  });

const experienceFields = z.object({
  company: requiredText("Company", 255),
  title: requiredText("Title", 255),
  employmentType: z.enum(EMPLOYMENT_TYPES),
  location: optionalText(255),
  startDate: dateOnly,
  endDate: dateValue,
  current: z.boolean(),
  description: optionalText(4000),
  sortOrder: integerValue,
});

export const experienceFormSchema = experienceFields.superRefine((value, ctx) => {
    if (value.current && value.endDate) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "Clear the end date for a current role",
      });
    }
    addDateOrderIssue(value.startDate, value.endDate, "endDate", ctx);
  });

const projectFields = z.object({
  name: requiredText("Project name", 255),
  description: optionalText(4000),
  role: optionalText(255),
  techStack: optionalText(1000),
  url: urlValue,
  repoUrl: urlValue,
  startDate: dateValue,
  endDate: dateValue,
  sortOrder: integerValue,
});

export const projectFormSchema = projectFields.superRefine((value, ctx) =>
  addDateOrderIssue(value.startDate, value.endDate, "endDate", ctx),
);

export const profileSkillFormSchema = z.object({
  name: requiredText("Skill", 120),
  category: optionalText(120),
  proficiencyLevel: levelValue,
  yearsOfExperience: yearsValue,
  sortOrder: integerValue,
});

const certificationFields = z.object({
  name: requiredText("Certification", 255),
  issuer: optionalText(255),
  issuedAt: dateValue,
  expiresAt: dateValue,
  credentialId: optionalText(255),
  credentialUrl: urlValue,
  sortOrder: integerValue,
});

export const certificationFormSchema = certificationFields.superRefine((value, ctx) =>
  addDateOrderIssue(value.issuedAt, value.expiresAt, "expiresAt", ctx),
);

export const profileLinkFormSchema = z.object({
  label: requiredText("Label", 100),
  url: z.string().trim().url("Enter a valid URL").max(2048),
  type: optionalText(100),
  isPublic: z.boolean(),
  sortOrder: integerValue,
});

const targetRoleFields = z.object({
  title: requiredText("Target role", 255),
  description: optionalText(4000),
  locationPreference: optionalText(255),
  workMode: optionalText(100),
  minSalary: salaryValue,
  maxSalary: salaryValue,
  currency: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{3}$/, "Use a three-letter currency code"),
  isActive: z.boolean(),
  priority: integerValue,
  skills: optionalText(1000),
});

export const targetRoleFormSchema = targetRoleFields.superRefine((value, ctx) => {
    if (value.minSalary && value.maxSalary && Number(value.minSalary) > Number(value.maxSalary)) {
      ctx.addIssue({
        code: "custom",
        path: ["maxSalary"],
        message: "Maximum salary must be greater than or equal to minimum salary",
      });
    }
  });

export const targetRoleActiveSchema = z.object({
  isActive: z.boolean(),
});

export const targetRoleListQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  active: z.enum(TARGET_ROLE_ACTIVE_FILTERS).optional(),
  sort: z.enum(TARGET_ROLE_SORTS).optional(),
  order: z.enum(TARGET_ROLE_ORDERS).optional(),
  page: z.coerce.number().int().min(1).max(10000).optional(),
});

export const profileUpdateSchema = profileFormSchema.partial();
export const educationUpdateSchema = educationFields.partial();
export const experienceUpdateSchema = experienceFields.partial();
export const projectUpdateSchema = projectFields.partial();
export const profileSkillUpdateSchema = profileSkillFormSchema
  .pick({ proficiencyLevel: true, yearsOfExperience: true, sortOrder: true })
  .partial();
export const certificationUpdateSchema = certificationFields.partial();
export const profileLinkUpdateSchema = profileLinkFormSchema.partial();
export const targetRoleUpdateSchema = targetRoleFields.partial();

export const uuidSchema = z.string().uuid();

export type ProfileFormValues = z.infer<typeof profileFormSchema>;
export type EducationFormValues = z.infer<typeof educationFormSchema>;
export type ExperienceFormValues = z.infer<typeof experienceFormSchema>;
export type ProjectFormValues = z.infer<typeof projectFormSchema>;
export type ProfileSkillFormValues = z.infer<typeof profileSkillFormSchema>;
export type CertificationFormValues = z.infer<typeof certificationFormSchema>;
export type ProfileLinkFormValues = z.infer<typeof profileLinkFormSchema>;
export type TargetRoleFormValues = z.infer<typeof targetRoleFormSchema>;
export type ProfileUpdateValues = z.infer<typeof profileUpdateSchema>;
export type EducationUpdateValues = z.infer<typeof educationUpdateSchema>;
export type ExperienceUpdateValues = z.infer<typeof experienceUpdateSchema>;
export type ProjectUpdateValues = z.infer<typeof projectUpdateSchema>;
export type ProfileSkillUpdateValues = z.infer<typeof profileSkillUpdateSchema>;
export type CertificationUpdateValues = z.infer<typeof certificationUpdateSchema>;
export type ProfileLinkUpdateValues = z.infer<typeof profileLinkUpdateSchema>;
export type TargetRoleUpdateValues = z.infer<typeof targetRoleUpdateSchema>;
export type TargetRoleListQueryInput = z.infer<typeof targetRoleListQuerySchema>;
