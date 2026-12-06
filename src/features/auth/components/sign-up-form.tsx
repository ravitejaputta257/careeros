"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { signUpWithEmail } from "@/features/auth/auth-actions";
import { AuthFormError } from "@/features/auth/components/auth-form-error";
import { AuthFormField } from "@/features/auth/components/auth-form-field";
import { AuthSubmitButton } from "@/features/auth/components/auth-submit-button";
import { signUpSchema, type SignUpInput } from "@/features/auth/schemas";
import { useAuthFormAction } from "@/features/auth/use-auth-form-action";

export function SignUpForm() {
  const { error, isPending, run } = useAuthFormAction();
  const form = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = form.handleSubmit((values) => {
    run(() => signUpWithEmail(values), "Account created successfully.");
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <AuthFormError message={error} />

      <AuthFormField
        label="Full name"
        type="text"
        autoComplete="name"
        placeholder="Ravi Teja Putta"
        error={form.formState.errors.name?.message}
        {...form.register("name")}
      />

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
        autoComplete="new-password"
        placeholder="At least 12 characters"
        error={form.formState.errors.password?.message}
        {...form.register("password")}
      />

      <AuthFormField
        label="Confirm password"
        type="password"
        autoComplete="new-password"
        placeholder="Repeat your password"
        error={form.formState.errors.confirmPassword?.message}
        {...form.register("confirmPassword")}
      />

      <AuthSubmitButton
        pending={isPending || form.formState.isSubmitting}
        pendingLabel="Creating account..."
        className="w-full"
      >
        Create account
      </AuthSubmitButton>
    </form>
  );
}
