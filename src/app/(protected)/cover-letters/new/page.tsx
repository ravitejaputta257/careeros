import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CoverLetterForm } from "@/features/cover-letter/components/cover-letter-form";
import { COVER_LETTER_VERIFICATION_REMINDER } from "@/features/cover-letter/constants";
import { requireUser } from "@/server/auth/session";
import { listCoverLetterApplicationOptions } from "@/server/cover-letter/cover-letter-service";
import { listTargetRoleOptions } from "@/server/profile/target-role-service";
import { listResumeVersionOptions } from "@/server/cover-letter/cover-letter-service";

export const metadata: Metadata = {
  title: "New cover letter",
  description: "Generate a grounded cover letter draft from your resume and target role.",
};

type NewCoverLetterPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function NewCoverLetterPage({ searchParams }: NewCoverLetterPageProps) {
  const user = await requireUser();
  const query = await searchParams;
  const [versions, targetRoles, applications] = await Promise.all([
    listResumeVersionOptions(user.id),
    listTargetRoleOptions(user.id),
    listCoverLetterApplicationOptions(user.id),
  ]);
  const defaultApplicationId = first(query.application);
  const defaultTargetRoleId = first(query.role);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <Link
        href="/cover-letters"
        className="inline-flex items-center gap-2 rounded-md text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Back to cover letters
      </Link>

      <header className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline">Grounded in your records</Badge>
          <Badge variant="secondary">Deterministic by default</Badge>
        </div>
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight">New cover letter draft</h1>
          <p className="text-muted-foreground">
            Select a resume version and a target role or job description. Unknown details stay as prompts for you to complete.
          </p>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(280px,420px)_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Draft inputs</CardTitle>
            <CardDescription>
              Tone, length, and optional application linking are saved with the draft.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {versions.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Create and save a resume version before generating a cover letter.
              </p>
            ) : (
              <CoverLetterForm
                versions={versions}
                targetRoles={targetRoles}
                applications={applications}
                defaultApplicationId={defaultApplicationId}
                defaultTargetRoleId={defaultTargetRoleId}
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Before you draft</CardTitle>
            <CardDescription>What CareerOS will and will not do.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>{COVER_LETTER_VERIFICATION_REMINDER}</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Every major claim is linked to your resume version, target role, application, or submitted description.</li>
              <li>Company-specific motivation, metrics, and recipient details are never invented.</li>
              <li>Drafts are editable. Only you can mark a version reviewed or final.</li>
              <li>CareerOS does not send emails, fill applications, or submit letters.</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
