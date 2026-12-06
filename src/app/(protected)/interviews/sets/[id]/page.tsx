import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatPracticeDuration } from "@/features/interview/format";
import { INTERVIEW_SECONDS_PER_QUESTION } from "@/features/interview/constants";
import { requireUser } from "@/server/auth/session";
import { getQuestionSetDetail } from "@/server/interview/interview-service";

export const metadata: Metadata = {
  title: "Question set",
  description: "Review a curated interview question set before starting practice.",
};

type QuestionSetDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function QuestionSetDetailPage({ params }: QuestionSetDetailPageProps) {
  const { id } = await params;
  const user = await requireUser();
  const set = await getQuestionSetDetail(id, user.timezone ?? "UTC");
  if (!set) notFound();

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link
        href="/interviews"
        className="inline-flex items-center gap-2 rounded-md text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Back to question sets
      </Link>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">{set.roleLabel}</Badge>
            <Badge variant="secondary">{set.category}</Badge>
          </div>
          <div className="space-y-1">
            <h1 className="text-3xl font-semibold tracking-tight">{set.name}</h1>
            <p className="text-muted-foreground">
              {set.questions.length} curated questions ·{" "}
              {formatPracticeDuration(INTERVIEW_SECONDS_PER_QUESTION * set.questions.length)} of
              timed practice
            </p>
          </div>
        </div>
        <Button asChild>
          <Link href={`/interviews/sessions/new?set=${set.id}`}>
            <Play aria-hidden="true" className="h-4 w-4" />
            Start practice
          </Link>
        </Button>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Questions</CardTitle>
          <CardDescription>
            Difficulty is a practice guide. CareerOS does not predict interview outcomes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="space-y-3">
            {set.questions.map((question, index) => (
              <li key={question.id} className="rounded-md border border-border p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium">Question {index + 1}</span>
                  <Badge variant={question.difficultyVariant}>{question.difficultyLabel}</Badge>
                  <Badge variant="outline">{question.category}</Badge>
                </div>
                <p className="mt-2 text-sm">{question.prompt}</p>
                {question.tags.length > 0 ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Tags: {question.tags.join(", ")}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
