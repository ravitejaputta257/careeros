"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { signInWithEmail } from "@/features/auth/auth-actions";
import { AuthFormError } from "@/features/auth/components/auth-form-error";
import { AuthFormField } from "@/features/auth/components/auth-form-field";
import { AuthSubmitButton } from "@/features/auth/components/auth-submit-button";
import { signInSchema, type SignInInput } from "@/features/auth/schemas";
import { useAuthFormAction } from "@/features/auth/use-auth-form-action";

export function SignInForm() {
  const { error, isPending, run } = useAuthFormAction();
  const form = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = form.handleSubmit((values) => {
    run(() => signInWithEmail(values), "Signed in successfully.");
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <AuthFormError message={error} />

      <AuthFormField
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        error={form.formState.errors.email?.message}
        {...form.register("email")}
      />

      <AuthFormField
        label="Password"
        type="password"
        autoComplete="current-password"
        placeholder="Your password"
        error={form.formState.errors.password?.message}
        {...form.register("password")}
      />

      <AuthSubmitButton
        pending={isPending || form.formState.isSubmitting}
        pendingLabel="Signing in..."
        className="w-full"
      >
        Sign in
      </AuthSubmitButton>
    </form>
  );
}
