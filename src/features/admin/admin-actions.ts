"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  IMPERSONATION_COOKIE,
  type AdminRole,
} from "@/features/admin/constants";
import {
  flagFormSchema,
  flagRuleDeleteSchema,
  flagRuleFormSchema,
  impersonationApproveSchema,
  impersonationRequestFormSchema,
  supportCaseFormSchema,
  supportCaseUpdateSchema,
  supportMessageSchema,
  userActionFormSchema,
} from "@/features/admin/schemas";
import type { FlagDetail, SupportCaseDetail } from "@/features/admin/types";
import { AppError } from "@/lib/errors";
import { zodFieldErrors } from "@/lib/validation";
import {
  assertCanApproveImpersonation,
  assertWritableAdminAction,
  requireAdminUser,
} from "@/server/admin/admin-access";
import { applyUserAction } from "@/server/admin/admin-service";
import {
  createFlag,
  createFlagRule,
  deleteFlagRule,
  updateFlag,
} from "@/server/admin/feature-flag-service";
import {
  addSupportMessage,
  createSupportCase,
  updateSupportCase,
} from "@/server/admin/support-service";
import {
  approveImpersonation,
  requestImpersonation,
  startImpersonation,
  stopImpersonation,
} from "@/server/admin/impersonation-service";
import type { ActionResult } from "@/types/action";

const WRITE_ROLES: readonly AdminRole[] = ["ADMIN", "SUPER_ADMIN"];

function readError(error: unknown, fallback: string): string {
  return error instanceof AppError ? error.message : fallback;
}

function invalid(error: z.ZodError, fallback: string): ActionResult<never> {
  return { ok: false, error: zodFieldErrors(error)[0]?.message ?? fallback };
}

function revalidateAdmin(): void {
  revalidatePath("/admin", "layout");
}

async function writableUser(roles?: readonly AdminRole[]) {
  const user = await requireAdminUser(roles);
  await assertWritableAdminAction(user);
  return user;
}

export async function applyUserActionAction(
  id: string,
  input: unknown,
): Promise<ActionResult> {
  const parsed = userActionFormSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the support action details.");
  try {
    const user = await writableUser(WRITE_ROLES);
    await applyUserAction(user, id, parsed.data, {
      ipAddress: null,
      userAgent: null,
    });
    revalidateAdmin();
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: readError(error, "Unable to update this user.") };
  }
}

export async function createFlagAction(input: unknown): Promise<ActionResult<FlagDetail>> {
  const parsed = flagFormSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the feature flag details.");
  try {
    const user = await writableUser(WRITE_ROLES);
    const flag = await createFlag(user, parsed.data, {
      ipAddress: null,
      userAgent: null,
    });
    revalidateAdmin();
    return { ok: true, data: flag };
  } catch (error) {
    return { ok: false, error: readError(error, "Unable to create the feature flag.") };
  }
}

export async function setFlagStatusAction(
  id: string,
  status: "ACTIVE" | "INACTIVE" | "ARCHIVED",
  reason: string,
): Promise<ActionResult> {
  try {
    const user = await writableUser(WRITE_ROLES);
    await updateFlag(user, id, { status, reason }, { ipAddress: null, userAgent: null });
    revalidateAdmin();
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: readError(error, "Unable to update the feature flag.") };
  }
}

export async function createFlagRuleAction(
  flagId: string,
  input: unknown,
): Promise<ActionResult<FlagDetail>> {
  const parsed = flagRuleFormSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the rule details.");
  try {
    const user = await writableUser(WRITE_ROLES);
    const flag = await createFlagRule(user, flagId, parsed.data, {
      ipAddress: null,
      userAgent: null,
    });
    revalidateAdmin();
    return { ok: true, data: flag };
  } catch (error) {
    return { ok: false, error: readError(error, "Unable to add the rule.") };
  }
}

export async function deleteFlagRuleAction(
  flagId: string,
  ruleId: string,
  input: unknown,
): Promise<ActionResult<FlagDetail>> {
  const parsed = flagRuleDeleteSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "A justification is required.");
  try {
    const user = await writableUser(WRITE_ROLES);
    const flag = await deleteFlagRule(user, flagId, ruleId, parsed.data.reason, {
      ipAddress: null,
      userAgent: null,
    });
    revalidateAdmin();
    return { ok: true, data: flag };
  } catch (error) {
    return { ok: false, error: readError(error, "Unable to remove the rule.") };
  }
}

export async function createSupportCaseAction(
  input: unknown,
): Promise<ActionResult<SupportCaseDetail>> {
  const parsed = supportCaseFormSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the support case details.");
  try {
    const user = await writableUser(WRITE_ROLES);
    const supportCase = await createSupportCase(
      user,
      {
        ...parsed.data,
        priority: Number(parsed.data.priority),
      },
      { ipAddress: null, userAgent: null },
    );
    revalidateAdmin();
    return { ok: true, data: supportCase };
  } catch (error) {
    return { ok: false, error: readError(error, "Unable to create the support case.") };
  }
}

export async function updateSupportCaseAction(
  id: string,
  input: unknown,
): Promise<ActionResult<SupportCaseDetail>> {
  const parsed = supportCaseUpdateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the support case update.");
  try {
    const user = await writableUser(WRITE_ROLES);
    const supportCase = await updateSupportCase(user, id, parsed.data, {
      ipAddress: null,
      userAgent: null,
    });
    revalidateAdmin();
    return { ok: true, data: supportCase };
  } catch (error) {
    return { ok: false, error: readError(error, "Unable to update the support case.") };
  }
}

export async function addSupportMessageAction(
  id: string,
  input: unknown,
): Promise<ActionResult<SupportCaseDetail>> {
  const parsed = supportMessageSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the message details.");
  try {
    const user = await writableUser();
    const supportCase = await addSupportMessage(user, id, parsed.data, {
      ipAddress: null,
      userAgent: null,
    });
    revalidateAdmin();
    return { ok: true, data: supportCase };
  } catch (error) {
    return { ok: false, error: readError(error, "Unable to add the message.") };
  }
}

export async function requestImpersonationAction(input: unknown): Promise<ActionResult> {
  const parsed = impersonationRequestFormSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "Check the support view request.");
  try {
    const user = await writableUser(WRITE_ROLES);
    await requestImpersonation(
      user,
      {
        targetUserId: parsed.data.targetUserId,
        scope: parsed.data.scope,
        reason: parsed.data.reason,
        durationMinutes: Number(parsed.data.durationMinutes),
      },
      { ipAddress: null, userAgent: null },
    );
    revalidateAdmin();
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: readError(error, "Unable to request support view.") };
  }
}

export async function approveImpersonationAction(
  id: string,
  input: unknown,
): Promise<ActionResult> {
  const parsed = impersonationApproveSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error, "A justification is required.");
  try {
    const user = await requireAdminUser();
    assertCanApproveImpersonation(user);
    await assertWritableAdminAction(user);
    await approveImpersonation(user, id, parsed.data, {
      ipAddress: null,
      userAgent: null,
    });
    revalidateAdmin();
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: readError(error, "Unable to approve the request.") };
  }
}

export async function startImpersonationAction(id: string): Promise<ActionResult> {
  try {
    const user = await writableUser(WRITE_ROLES);
    const result = await startImpersonation(user, id, {
      ipAddress: null,
      userAgent: null,
    });
    const cookieStore = await cookies();
    cookieStore.set(IMPERSONATION_COOKIE, result.token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 30,
    });
    revalidateAdmin();
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: readError(error, "Unable to start support view.") };
  }
}

export async function stopImpersonationFormAction(): Promise<void> {
  await stopImpersonationAction();
}

export async function stopImpersonationAction(): Promise<ActionResult> {
  try {
    const user = await requireAdminUser();
    const cookieStore = await cookies();
    const token = cookieStore.get(IMPERSONATION_COOKIE)?.value;
    await stopImpersonation(user, token, {
      ipAddress: null,
      userAgent: null,
    });
    cookieStore.delete(IMPERSONATION_COOKIE);
    revalidateAdmin();
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: readError(error, "Unable to end support view.") };
  }
}
