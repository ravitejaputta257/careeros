"use client";

import { authClient } from "@/lib/auth-client";
import type { SignInInput, SignUpInput } from "@/features/auth/schemas";

export type AuthActionResult =
  | { ok: true }
  | { ok: false; error: string };

function readErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === "object" && error !== null && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message.length > 0) {
      return message;
    }
  }

  return fallback;
}

export async function signInWithEmail(values: SignInInput): Promise<AuthActionResult> {
  const result = await authClient.signIn.email({
    email: values.email,
    password: values.password,
  });

  if (result.error) {
    return {
      ok: false,
      error: readErrorMessage(result.error, "Unable to sign in. Check your details and try again."),
    };
  }

  return { ok: true };
}

export async function signUpWithEmail(values: SignUpInput): Promise<AuthActionResult> {
  const result = await authClient.signUp.email({
    name: values.name,
    email: values.email,
    password: values.password,
  });

  if (result.error) {
    return {
      ok: false,
      error: readErrorMessage(result.error, "Unable to create your account. Try again."),
    };
  }

  return { ok: true };
}

export async function signOutCurrentSession(): Promise<AuthActionResult> {
  const result = await authClient.signOut();

  if (result.error) {
    return {
      ok: false,
      error: readErrorMessage(result.error, "Unable to sign out. Try again."),
    };
  }

  return { ok: true };
}
