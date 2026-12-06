import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CURATED_QUESTION_SET_IDS, INTERVIEW_SAFETY_REMINDER } from "@/features/interview/constants";
import { SessionStartForm } from "@/features/interview/components/session-start-form";
import { isUuid } from "@/lib/validation";
import { requireUser } from "@/server/auth/session";
import {
  listInterviewApplicationOptions,
  listQuestionSets,
} from "@/server/interview/interview-service";
import { interviewQuestionSetListQuerySchema } from "@/features/interview/schemas";

export const metadata: Metadata = {
  title: "New interview session",
  description: "Create a text or timed interview practice session from a curated set or custom prompt.",
};

type NewSessionPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function NewSessionPage({ searchParams }: NewSessionPageProps) {
  const user = await requireUser();
  const query = await searchParams;
  const [sets, applications] = await Promise.all([
    listQuestionSets(
      interviewQuestionSetListQuerySchema.parse({}),
      user.timezone ?? "UTC",
    ),
    listInterviewApplicationOptions(user.id),
  ]);

  const rawSet = first(query.set);
  const rawApplication = first(query.application);
  const defaultQuestionSetId = rawSet && CURATED_QUESTION_SET_IDS.includes(rawSet) ? rawSet : undefined;
  const defaultApplicationId =
    rawApplication && isUuid(rawApplication)
      ? applications.find((application) => application.id === rawApplication)?.id
      : undefined;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <Link
        href="/interviews"
        className="inline-flex items-center gap-2 rounded-md text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Back to question sets
      </Link>

      <header className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline">Curated or custom</Badge>
          <Badge variant="secondary">You control when it starts</Badge>
        </div>
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight">New practice session</h1>
          <p className="text-muted-foreground">
            Choose a curated question set or enter one prompt of your own. Sessions stay saved until you start them.
          </p>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(280px,520px)_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Session details</CardTitle>
            <CardDescription>
              Mode and optional application links are saved with the session.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SessionStartForm
              questionSets={sets.items}
              applications={applications}
              defaultQuestionSetId={defaultQuestionSetId}
              defaultApplicationId={defaultApplicationId}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Before you practise</CardTitle>
            <CardDescription>What CareerOS will and will not do.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>{INTERVIEW_SAFETY_REMINDER}</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Timed sessions allow three minutes per question. The timer never submits an answer.</li>
              <li>Answers are stored only after you save them with all five STAR sections.</li>
              <li>Self-assessment scores are your own ratings, never predicted interview outcomes.</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
