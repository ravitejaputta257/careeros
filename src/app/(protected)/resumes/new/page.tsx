import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ResumeForm } from "@/features/resume/components/resume-form";
import { requireUser } from "@/server/auth/session";
import { listResumeTemplates } from "@/server/resume/resume-service";

export const metadata: Metadata = {
  title: "New resume",
  description: "Create a structured ATS-conscious resume.",
};

export default async function NewResumePage() {
  await requireUser();
  const templates = await listResumeTemplates();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href="/resumes"
        className="inline-flex items-center gap-2 rounded-md text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Back to resumes
      </Link>

      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">New resume</h1>
        <p className="text-muted-foreground">
          Choose a template and decide whether to start from your saved profile facts.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Resume details</CardTitle>
          <CardDescription>
            You can add, reorder, hide, and edit sections after creation.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResumeForm templates={templates} />
        </CardContent>
      </Card>
    </div>
  );
}
