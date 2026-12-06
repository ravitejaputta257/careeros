"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  INTERVIEW_RUBRIC_CRITERIA,
  INTERVIEW_SAFETY_REMINDER,
} from "@/features/interview/constants";
import { formatPracticeDuration } from "@/features/interview/format";
import {
  setInterviewSessionStatusAction,
  startInterviewSessionAction,
} from "@/features/interview/interview-actions";
import { InterviewTimer } from "@/features/interview/components/interview-timer";
import { SelfAssessmentForm } from "@/features/interview/components/self-assessment-form";
import { StarAnswerForm } from "@/features/interview/components/star-answer-form";
import type {
  InterviewAnswerView,
  InterviewSessionDetail,
} from "@/features/interview/types";

type Tab = "practice" | "summary";

function SavedAnswer({ answer }: { answer: InterviewAnswerView }) {
  if (!answer.star) {
    return <p className="text-sm text-muted-foreground">No answer was saved for this question.</p>;
  }

  return (
    <div className="space-y-3">
      {(
        [
          ["Situation", answer.star.situation],
          ["Task", answer.star.task],
          ["Action", answer.star.action],
          ["Result", answer.star.result],
          ["Reflection", answer.star.reflection],
        ] as const
      ).map(([label, value]) => (
        <div key={label} className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="whitespace-pre-wrap text-sm">{value}</p>
        </div>
      ))}
    </div>
  );
}

function FeedbackSummary({ answer }: { answer: InterviewAnswerView }) {
  if (!answer.feedback) {
    return <p className="text-sm text-muted-foreground">No self-assessment saved for this answer.</p>;
  }

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium">
        Overall {answer.feedback.overallScore.toFixed(2)} / 5
      </p>
      <ul className="space-y-2">
        {INTERVIEW_RUBRIC_CRITERIA.map((criterion) => {
          const rating = answer.feedback?.rubric.criteria.find((item) => item.key === criterion.key);
          return (
            <li key={criterion.key} className="flex items-center justify-between gap-3 text-sm">
              <span className="text-muted-foreground">{criterion.label}</span>
              <span className="font-medium tabular-nums">{rating?.rating ?? "—"} / 5</span>
            </li>
          );
        })}
      </ul>
      {answer.feedback.rubric.notes ? (
        <p className="text-sm text-muted-foreground">{answer.feedback.rubric.notes}</p>
      ) : null}
    </div>
  );
}

export function SessionView({ initialDetail }: { initialDetail: InterviewSessionDetail }) {
  const router = useRouter();
  const [detail, setDetail] = useState(initialDetail);
  const [tab, setTab] = useState<Tab>("practice");
  const [pending, setPending] = useState(false);
  const active = detail.status === "IN_PROGRESS";
  const closed = detail.status === "COMPLETED" || detail.status === "CANCELED";
  const answeredCount = detail.answers.filter((answer) => answer.answer.trim().length > 0).length;
  const assessedCount = detail.answers.filter((answer) => answer.feedback !== null).length;

  function apply(next: InterviewSessionDetail, message: string) {
    setDetail(next);
    toast.success(message);
    router.refresh();
  }

  async function start() {
    setPending(true);
    const result = await startInterviewSessionAction(detail.id);
    setPending(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    apply(result.data, "Session started. Manage your time and save each answer.");
  }

  async function changeStatus(status: "COMPLETED" | "CANCELED") {
    const message =
      status === "COMPLETED"
        ? "Complete this session? Unsaved answers will not be kept."
        : "Cancel this practice session? Saved answers will remain available.";
    if (!window.confirm(message)) return;
    setPending(true);
    const result = await setInterviewSessionStatusAction(detail.id, { status });
    setPending(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    apply(result.data, status === "COMPLETED" ? "Session completed." : "Session canceled.");
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={detail.statusVariant}>{detail.statusLabel}</Badge>
              <Badge variant="outline">{detail.modeLabel}</Badge>
              {detail.applicationTitle ? <Badge variant="success">Linked application</Badge> : null}
            </div>
            <CardTitle>{detail.title}</CardTitle>
            <CardDescription>
              {detail.applicationTitle ?? detail.questionSetName ?? "Custom practice"} ·{" "}
              {detail.questionCount} question{detail.questionCount === 1 ? "" : "s"} ·{" "}
              {formatPracticeDuration(detail.durationSec)} total
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Session view">
            {([
              ["practice", "Practice"],
              ["summary", "Summary"],
            ] as const).map(([value, label]) => (
              <Button
                key={value}
                type="button"
                size="sm"
                variant={tab === value ? "default" : "outline"}
                aria-pressed={tab === value}
                onClick={() => setTab(value)}
              >
                {label}
              </Button>
            ))}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        <p
          className="rounded-md border border-border bg-muted/30 p-3 text-sm text-foreground/80"
          role="note"
        >
          {INTERVIEW_SAFETY_REMINDER}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <InterviewTimer
            startedAtIso={detail.startedAtIso}
            durationSec={detail.durationSec}
            active={active}
          />
          <div className="flex flex-wrap gap-2" role="group" aria-label="Session controls">
            {detail.status === "SCHEDULED" ? (
              <Button type="button" size="sm" disabled={pending} onClick={start}>
                <Play aria-hidden="true" className="h-4 w-4" />
                {pending ? "Starting…" : "Start session"}
              </Button>
            ) : null}
            {active ? (
              <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => changeStatus("COMPLETED")}>
                <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
                Complete
              </Button>
            ) : null}
            {!closed ? (
              <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => changeStatus("CANCELED")}>
                Cancel session
              </Button>
            ) : null}
          </div>
        </div>

        {tab === "practice" ? (
          <div className="space-y-5" aria-label="Practice questions">
            <p className="text-xs text-muted-foreground">
              {answeredCount} of {detail.questionCount} answers saved · {assessedCount} self-assessments
              recorded. Saving an answer uses the latest STAR text in the summary.
            </p>
            <ol className="space-y-5">
              {detail.answers.map((answer, index) => (
                <li key={answer.id} className="space-y-4 rounded-lg border border-border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-sm font-medium">Question {index + 1}</p>
                      <p className="text-sm">{answer.prompt}</p>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {answer.answer.trim() ? (
                        <Badge variant="success">Answer saved</Badge>
                      ) : (
                        <Badge variant="outline">Not saved</Badge>
                      )}
                      {answer.feedback ? <Badge variant="secondary">Assessed</Badge> : null}
                    </div>
                  </div>

                  <details open={active && !answer.star}>
                    <summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      STAR answer
                    </summary>
                    <div className="mt-4">
                      {active ? (
                        <StarAnswerForm
                          sessionId={detail.id}
                          answer={answer}
                          active={active}
                          onSaved={(next) => apply(next, "Answer saved.")}
                        />
                      ) : (
                        <SavedAnswer answer={answer} />
                      )}
                    </div>
                  </details>

                  <details>
                    <summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      Structured self-assessment
                    </summary>
                    <div className="mt-4 space-y-4">
                      {active ? (
                        <SelfAssessmentForm
                          sessionId={detail.id}
                          answer={answer}
                          active={active}
                          onSaved={(next) => apply(next, "Self-assessment saved.")}
                        />
                      ) : (
                        <FeedbackSummary answer={answer} />
                      )}
                    </div>
                  </details>
                </li>
              ))}
            </ol>
          </div>
        ) : null}

        {tab === "summary" ? (
          <div className="space-y-4" aria-label="Session summary">
            <p className="text-xs text-muted-foreground">
              Scores are your own 1–5 ratings averaged across four criteria. They are a practice
              record, not a prediction of an interview outcome.
            </p>
            <ol className="space-y-3">
              {detail.answers.map((answer, index) => (
                <li key={answer.id} className="rounded-md border border-border p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium">Question {index + 1}</p>
                    <Badge variant={answer.feedback ? "success" : "outline"}>
                      {answer.feedback
                        ? `${answer.feedback.overallScore.toFixed(2)} / 5`
                        : "Not assessed"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{answer.prompt}</p>
                  <div className="mt-3">
                    <FeedbackSummary answer={answer} />
                  </div>
                </li>
              ))}
            </ol>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
