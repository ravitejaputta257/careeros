import type { Metadata } from "next";
import Link from "next/link";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { AuthShell } from "@/features/auth/components/auth-shell";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your CareerOS workspace.",
};

export default function SignInPage() {
  return (
    <AuthShell
      title="Welcome back"
      description="Sign in to continue your job search workspace."
      footer={
        <>
          New to CareerOS?{" "}
          <Link className="font-medium text-primary hover:underline" href="/sign-up">
            Create an account
          </Link>
        </>
      }
    >
      <SignInForm />
    </AuthShell>
  );
}
