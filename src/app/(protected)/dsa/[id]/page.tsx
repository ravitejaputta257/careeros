import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DeleteButton } from "@/components/ui/delete-button";
import { DsaProblemForm } from "@/features/dsa/components/dsa-problem-form";
import { DsaStatusForm } from "@/features/dsa/components/dsa-status-form";
import { deleteDsaProblemAction } from "@/features/dsa/dsa-actions";
import { DSA_SAFETY_REMINDER } from "@/features/dsa/constants";
import { NotFoundError } from "@/lib/errors";
import { requireUser } from "@/server/auth/session";
import { getDsaFilterOptions, getDsaProblemDetail } from "@/server/dsa/dsa-service";

export const metadata: Metadata = {
  title: "DSA problem",
  description: "Edit a tracked DSA problem, solve state, private notes, and revision date.",
};

type DsaProblemPageProps = { params: Promise<{ id: string }> };

export default async function DsaProblemPage({ params }: DsaProblemPageProps) {
  const { id } = await params;
  const user = await requireUser();
  const timeZone = user.timezone ?? "UTC";

  let detail;
  try {
    detail = await getDsaProblemDetail(user.id, id, timeZone);
  } catch (error) {
    if (!(error instanceof NotFoundError)) throw error;
  }
  if (!detail) notFound();

  const { topics } = await getDsaFilterOptions();

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="space-y-3">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href="/dsa">
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            Back to DSA tracker
          </Link>
        </Button>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold tracking-tight">{detail.title}</h1>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={detail.statusVariant}>{detail.statusLabel}</Badge>
              <Badge variant={detail.difficultyVariant}>{detail.difficultyLabel}</Badge>
              <Badge variant="outline">{detail.platformLabel}</Badge>
              {detail.solvedLabel ? <Badge variant="success">Solved {detail.solvedLabel}</Badge> : null}
              {detail.nextReviewLabel ? (
                <Badge variant="warning">Review {detail.nextReviewLabel}</Badge>
              ) : null}
            </div>
          </div>
          <DeleteButton
            onDelete={deleteDsaProblemAction.bind(null, detail.id)}
            confirmMessage={`Delete ${detail.title} from your tracker? This removes its scheduled revision.`}
            successMessage="DSA problem deleted."
            redirectTo="/dsa"
          />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Solve state</CardTitle>
          <CardDescription>
            Save a state change immediately. Use Solved or Mastered with the date you actually solved it.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DsaStatusForm
            key={`status-${detail.updatedAtIso}`}
            problemId={detail.id}
            problem={detail}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Edit problem</CardTitle>
          <CardDescription>
            Change metadata, topic tags, private notes, hints, and the next review date. Nothing is saved until you choose Save problem.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DsaProblemForm
            key={`problem-${detail.updatedAtIso}`}
            topics={topics}
            problemId={detail.id}
            initialProblem={detail}
          />
        </CardContent>
      </Card>

      <p className="rounded-md border border-border bg-muted/30 p-3 text-sm text-muted-foreground" role="note">
        {DSA_SAFETY_REMINDER}
      </p>
    </div>
  );
}
