import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { SessionView } from "@/features/interview/components/session-view";
import { NotFoundError } from "@/lib/errors";
import { requireUser } from "@/server/auth/session";
import { getInterviewSessionDetail } from "@/server/interview/interview-service";

export const metadata: Metadata = {
  title: "Interview session",
  description: "Practice a saved interview session and review your saved answers and self-assessment.",
};

type SessionDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function SessionDetailPage({ params }: SessionDetailPageProps) {
  const { id } = await params;
  const user = await requireUser();

  let detail;
  try {
    detail = await getInterviewSessionDetail(user.id, id, user.timezone ?? "UTC");
  } catch (error) {
    if (!(error instanceof NotFoundError)) throw error;
  }
  if (!detail) notFound();

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link
        href="/interviews/sessions"
        className="inline-flex items-center gap-2 rounded-md text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Back to practice sessions
      </Link>

      <SessionView initialDetail={detail} />
    </div>
  );
}
