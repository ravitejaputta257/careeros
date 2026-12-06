import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextResponse } from "next/server";
import { z } from "zod";
import {
  IMPERSONATION_COOKIE,
  IMPERSONATION_SCOPES,
} from "@/features/admin/constants";
import { adminLabel, formatAdminDate } from "@/features/admin/format";
import type { ImpersonationActiveView } from "@/features/admin/types";
import { getServerEnv } from "@/lib/env";
import { prisma } from "@/lib/prisma";

const tokenSchema = z.object({
  requestId: z.string().uuid(),
  adminUserId: z.string().uuid(),
  targetUserId: z.string().uuid(),
  targetEmail: z.string().email(),
  scope: z.enum(IMPERSONATION_SCOPES),
  startedAt: z.string(),
  expiresAt: z.string(),
});

export type ImpersonationTokenPayload = z.infer<typeof tokenSchema>;

function signature(body: string): string {
  return createHmac("sha256", getServerEnv().BETTER_AUTH_SECRET)
    .update(body)
    .digest("base64url");
}

export function issueImpersonationToken(payload: ImpersonationTokenPayload): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${signature(body)}`;
}

export function readImpersonationToken(value: string | undefined | null): ImpersonationTokenPayload | null {
  if (!value) return null;

  const [body, suppliedSignature] = value.split(".");
  if (!body || !suppliedSignature) return null;

  const expected = Buffer.from(signature(body));
  const actual = Buffer.from(suppliedSignature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;

  let decoded: unknown;
  try {
    decoded = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }

  const parsed = tokenSchema.safeParse(decoded);
  return parsed.success ? parsed.data : null;
}

export async function readActiveImpersonation(
  value: string | undefined | null,
  currentUserId: string,
): Promise<ImpersonationActiveView | null> {
  const payload = readImpersonationToken(value);
  if (!payload || payload.adminUserId !== currentUserId) return null;

  const expiresAt = new Date(payload.expiresAt);
  if (Number.isNaN(expiresAt.getTime()) || expiresAt.getTime() <= Date.now()) return null;

  const events = await prisma.auditLog.findMany({
    where: {
      action: "ADMIN_IMPERSONATION",
      targetType: "IMPERSONATION_REQUEST",
      targetId: payload.requestId,
      occurredAt: { gte: new Date(payload.startedAt) },
    },
    select: { context: true },
    orderBy: { occurredAt: "asc" },
  });

  const stopped = events.some((event) => {
    if (!event.context || typeof event.context !== "object" || Array.isArray(event.context)) {
      return false;
    }
    return (event.context as Record<string, unknown>).event === "STOPPED";
  });
  if (stopped) return null;

  const expiresLabel = formatAdminDate(expiresAt);
  return {
    requestId: payload.requestId,
    adminUserId: payload.adminUserId,
    targetUserId: payload.targetUserId,
    targetEmail: payload.targetEmail,
    scope: payload.scope,
    scopeLabel: adminLabel(payload.scope),
    expiresAt: payload.expiresAt,
    expiresLabel: expiresLabel ?? expiresAt.toISOString(),
  };
}

export function attachImpersonationCookie(response: NextResponse, token: string): void {
  response.cookies.set(IMPERSONATION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 30,
  });
}

export function clearImpersonationCookie(response: NextResponse): void {
  response.cookies.set(IMPERSONATION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}
