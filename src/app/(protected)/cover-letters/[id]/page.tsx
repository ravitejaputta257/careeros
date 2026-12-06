import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CoverLetterView } from "@/features/cover-letter/components/cover-letter-view";
import { NotFoundError } from "@/lib/errors";
import { requireUser } from "@/server/auth/session";
import { getCoverLetterDetail } from "@/server/cover-letter/cover-letter-service";

export const metadata: Metadata = {
  title: "Cover letter draft",
  description: "Review, edit, and track versions of a grounded cover letter draft.",
};

type CoverLetterDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function CoverLetterDetailPage({ params }: CoverLetterDetailPageProps) {
  const { id } = await params;
  const user = await requireUser();

  let letter = null;
  try {
    letter = await getCoverLetterDetail(user.id, id, user.timezone ?? "UTC");
  } catch (error) {
    if (!(error instanceof NotFoundError)) throw error;
  }
  if (!letter) notFound();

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
          <Badge variant="outline">Editable draft</Badge>
          <Badge variant="secondary">Version history</Badge>
          {letter.applicationId ? <Badge variant="success">Linked application</Badge> : null}
        </div>
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight">{letter.title}</h1>
          <p className="text-muted-foreground">
            Review each claim, save an explicit version, then verify details before copying or exporting.
          </p>
        </div>
      </header>

      <CoverLetterView letter={letter} />
    </div>
  );
}
