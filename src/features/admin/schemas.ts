import { z } from "zod";
import {
  FLAG_SCOPES,
  IMPERSONATION_SCOPES,
  MIN_REASON_LENGTH,
  USER_ACTION_VALUES,
} from "@/features/admin/constants";

const uuid = z.string().uuid("Enter a valid ID.");
const reason = z
  .string()
  .trim()
  .min(MIN_REASON_LENGTH, `Use at least ${MIN_REASON_LENGTH} characters`)
  .max(1000, "Use 1000 characters or fewer");
const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date in YYYY-MM-DD format");

export const adminUserListQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  status: z.enum(["ALL", "PENDING_VERIFICATION", "ACTIVE", "SUSPENDED", "DELETED"]).default("ALL"),
  role: z.enum(["ALL", "USER", "SUPPORT", "ADMIN", "SUPER_ADMIN"]).default("ALL"),
  sort: z.enum(["created", "email", "status"]).default("created"),
  order: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const userActionSchema = z.object({
  action: z.enum(USER_ACTION_VALUES),
  reason,
});

export const auditListQuerySchema = z.object({
  action: z
    .enum([
      "ALL",
      "CREATE",
      "UPDATE",
      "DELETE",
      "READ",
      "EXPORT",
      "LOGIN",
      "LOGOUT",
      "MFA_ENABLED",
      "MFA_DISABLED",
      "PERMISSION_CHANGE",
      "BILLING_CHANGE",
      "ADMIN_IMPERSONATION",
      "DATA_DELETION",
    ])
    .default("ALL"),
  actorId: uuid.optional(),
  targetType: z.string().trim().max(100).optional(),
  from: isoDate.optional(),
  to: isoDate.optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const flagCreateSchema = z.object({
  key: z
    .string()
    .trim()
    .min(2, "Key is required")
    .max(100, "Use 100 characters or fewer")
    .regex(/^[A-Z][A-Z0-9_]*$/, "Use uppercase letters, numbers, and underscores only"),
  description: z.string().trim().max(500).optional(),
  status: z.enum(["DRAFT", "ACTIVE", "INACTIVE"]).default("DRAFT"),
  defaultEnabled: z.boolean().default(false),
  reason,
});

export const flagUpdateSchema = z
  .object({
    description: z.string().trim().max(500).nullable().optional(),
    status: z.enum(["DRAFT", "ACTIVE", "INACTIVE", "ARCHIVED"]).optional(),
    defaultEnabled: z.boolean().optional(),
    reason,
  })
  .refine(
    (value) =>
      [value.description, value.status, value.defaultEnabled].some(
        (field) => field !== undefined,
      ),
    { message: "Provide at least one field to update." },
  );

export const flagRuleCreateSchema = z
  .object({
    scope: z.enum(FLAG_SCOPES),
    scopeValue: z.string().trim().min(1, "Scope value is required").max(255),
    enabled: z.boolean(),
    reason,
  })
  .refine(
    (value) => value.scope !== "GLOBAL" || value.scopeValue.toLowerCase() === "global",
    { message: "GLOBAL rules use the scope value 'global'.", path: ["scopeValue"] },
  );

export const supportCaseCreateSchema = z.object({
  userId: uuid,
  subject: z.string().trim().min(3, "Subject is required").max(255),
  description: reason,
  priority: z.number().int().min(0).max(5).default(0),
});

export const supportCaseUpdateSchema = z.object({
  status: z.enum(["OPEN", "IN_PROGRESS", "WAITING", "RESOLVED", "CLOSED"]),
  assignedAdminId: uuid.nullable().optional(),
  reason,
});

export const supportMessageSchema = z.object({
  body: z.string().trim().min(1, "Write a message").max(4000, "Use 4000 characters or fewer"),
  isInternal: z.boolean().default(false),
  reason,
});

export const supportCaseListQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  status: z
    .enum(["ALL", "OPEN", "IN_PROGRESS", "WAITING", "RESOLVED", "CLOSED"])
    .default("ALL"),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const impersonationRequestSchema = z.object({
  targetUserId: uuid,
  scope: z.enum(IMPERSONATION_SCOPES),
  reason,
  durationMinutes: z.number().int().min(5).max(30),
});

export const impersonationApproveSchema = z.object({
  reason,
});

export const impersonationStartSchema = z.object({});

export const flagRuleDeleteSchema = z.object({ reason });

export const userActionFormSchema = z.object({
  action: z.enum(USER_ACTION_VALUES),
  reason,
});

export const flagFormSchema = z.object({
  key: z
    .string()
    .trim()
    .min(2, "Key is required")
    .max(100)
    .regex(/^[A-Z][A-Z0-9_]*$/, "Use uppercase letters, numbers, and underscores only"),
  description: z.string().trim().max(500).default(""),
  status: z.enum(["DRAFT", "ACTIVE", "INACTIVE"]).default("DRAFT"),
  defaultEnabled: z.boolean().default(false),
  reason,
});

export const flagRuleFormSchema = z
  .object({
    scope: z.enum(FLAG_SCOPES),
    scopeValue: z.string().trim().min(1, "Scope value is required").max(255),
    enabled: z.boolean().default(false),
    reason,
  })
  .refine(
    (value) => value.scope !== "GLOBAL" || value.scopeValue.toLowerCase() === "global",
    { message: "GLOBAL rules use the scope value 'global'.", path: ["scopeValue"] },
  );

export const supportCaseFormSchema = z.object({
  userId: uuid,
  subject: z.string().trim().min(3, "Subject is required").max(255),
  description: reason,
  priority: z.enum(["0", "1", "2", "3"]).default("0"),
});

export const impersonationRequestFormSchema = z.object({
  targetUserId: uuid,
  scope: z.enum(IMPERSONATION_SCOPES),
  reason,
  durationMinutes: z.enum(["5", "10", "15", "30"]).default("15"),
});

export type AdminUserListQueryValues = z.infer<typeof adminUserListQuerySchema>;
export type UserActionValues = z.infer<typeof userActionSchema>;
export type AuditListQueryValues = z.infer<typeof auditListQuerySchema>;
export type FlagCreateValues = z.infer<typeof flagCreateSchema>;
export type FlagUpdateValues = z.infer<typeof flagUpdateSchema>;
export type FlagRuleCreateValues = z.infer<typeof flagRuleCreateSchema>;
export type SupportCaseCreateValues = z.infer<typeof supportCaseCreateSchema>;
export type SupportCaseUpdateValues = z.infer<typeof supportCaseUpdateSchema>;
export type SupportMessageValues = z.infer<typeof supportMessageSchema>;
export type SupportCaseListQueryValues = z.infer<typeof supportCaseListQuerySchema>;
export type ImpersonationRequestValues = z.infer<typeof impersonationRequestSchema>;
export type ImpersonationApproveValues = z.infer<typeof impersonationApproveSchema>;
export type FlagRuleDeleteValues = z.infer<typeof flagRuleDeleteSchema>;
export type UserActionFormValues = z.infer<typeof userActionFormSchema>;
export type FlagFormValues = z.infer<typeof flagFormSchema>;
export type FlagRuleFormValues = z.infer<typeof flagRuleFormSchema>;
export type SupportCaseFormValues = z.infer<typeof supportCaseFormSchema>;
export type ImpersonationRequestFormValues = z.infer<typeof impersonationRequestFormSchema>;
