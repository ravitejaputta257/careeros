import { NOTIFICATION_EMAIL_BODY, NOTIFICATION_EMAIL_SUBJECT } from "@/features/notifications/constants";
import { getServerEnv } from "@/lib/env";

export type EmailSendResult = {
  status: "SENT" | "FAILED" | "SUPPRESSED";
  providerMessageId: string | null;
  error: string | null;
};

export function isNotificationEmailConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(env.RESEND_API_KEY && env.NOTIFICATION_EMAIL_FROM);
}

export async function sendNotificationEmail(to: string): Promise<EmailSendResult> {
  const env = getServerEnv();
  if (!env.RESEND_API_KEY || !env.NOTIFICATION_EMAIL_FROM) {
    return {
      status: "SUPPRESSED",
      providerMessageId: null,
      error: "Email provider is not configured.",
    };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.NOTIFICATION_EMAIL_FROM,
        to: [to],
        subject: NOTIFICATION_EMAIL_SUBJECT,
        text: NOTIFICATION_EMAIL_BODY,
      }),
      signal: AbortSignal.timeout(8000),
    });

    const payload = (await response.json().catch(() => ({}))) as { id?: unknown };
    if (!response.ok) {
      return {
        status: "FAILED",
        providerMessageId: null,
        error: `Email provider rejected the message (${response.status}).`,
      };
    }

    return {
      status: "SENT",
      providerMessageId: typeof payload.id === "string" ? payload.id : null,
      error: null,
    };
  } catch {
    return {
      status: "FAILED",
      providerMessageId: null,
      error: "Email provider could not be reached.",
    };
  }
}
