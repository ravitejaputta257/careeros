import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, FileText, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ImportFilters } from "@/features/imports/components/import-filters";
import {
  IMPORT_UNTRUSTED_TEXT_NOTICE,
} from "@/features/imports/constants";
import { importQueryHref, parseImportQuery } from "@/features/imports/query";
import { requireUser } from "@/server/auth/session";
import { listImports } from "@/server/imports/import-service";

export const metadata: Metadata = {
  title: "Imports",
  description: "Review pasted job descriptions before using them in CareerOS.",
};

type ImportsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ImportsPage({ searchParams }: ImportsPageProps) {
  const user = await requireUser();
  const query = parseImportQuery(await searchParams);
  const imports = await listImports(user.id, query, user.timezone ?? "UTC");

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <FileText aria-hidden="true" className="h-7 w-7 text-primary" />
            <h1 className="text-3xl font-semibold tracking-tight">Imports</h1>
          </div>
          <p className="text-muted-foreground">
            Save job descriptions you paste yourself, then review them before use.
          </p>
        </div>
        <Button asChild>
          <Link href="/imports/new">
            <Plus aria-hidden="true" className="h-4 w-4" />
            Paste job description
          </Link>
        </Button>
      </div>

      <Card>
        <CardContent className="p-6">
          <ImportFilters
            status={imports.status}
            q={imports.q}
            sort={imports.sort}
            order={imports.order}
          />
        </CardContent>
      </Card>

      <div className="space-y-4">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {imports.total} {imports.total === 1 ? "draft" : "drafts"} · page {imports.page} of{" "}
          {imports.totalPages}
        </p>

        {imports.items.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-3 px-6 py-12 text-center">
              <FileText aria-hidden="true" className="h-8 w-8 text-muted-foreground" />
              <div className="space-y-1">
                <p className="font-medium">No import drafts in this view</p>
                <p className="max-w-xl text-sm text-muted-foreground">
                  {IMPORT_UNTRUSTED_TEXT_NOTICE}
                </p>
              </div>
              <Button asChild variant="outline">
                <Link href="/imports/new">Paste your first job description</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <ul className="grid gap-4 lg:grid-cols-2" aria-label="Import drafts">
            {imports.items.map((item) => (
              <li key={item.id}>
                <Card className="h-full">
                  <CardContent className="flex h-full flex-col gap-3 p-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary">{item.statusLabel}</Badge>
                      <Badge variant="outline">{item.sourceTypeLabel}</Badge>
                    </div>
                    <div className="min-w-0 space-y-1">
                      <h2 className="truncate text-base font-semibold tracking-tight">
                        <Link
                          href={`/imports/${item.id}`}
                          className="rounded-md hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {item.title}
                        </Link>
                      </h2>
                      <p className="line-clamp-2 text-sm text-muted-foreground">{item.excerpt}</p>
                    </div>
                    <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span>{item.charCount} characters</span>
                      <span>Updated {item.updatedLabel}</span>
                      {item.applicationId ? (
                        <Link
                          href={`/applications/${item.applicationId}`}
                          className="inline-flex items-center gap-1 rounded-md font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          View application
                          <ExternalLink aria-hidden="true" className="h-3 w-3" />
                        </Link>
                      ) : null}
                    </div>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>

      {imports.totalPages > 1 ? (
        <nav className="flex items-center justify-between gap-3" aria-label="Imports pagination">
          <Button
            asChild
            variant="outline"
            size="sm"
            disabled={imports.page <= 1}
          >
            <Link href={importQueryHref({ ...query, page: Math.max(1, imports.page - 1) })}>
              Previous
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="sm"
            disabled={imports.page >= imports.totalPages}
          >
            <Link
              href={importQueryHref({ ...query, page: Math.min(imports.totalPages, imports.page + 1) })}
            >
              Next
            </Link>
          </Button>
        </nav>
      ) : null}
    </div>
  );
}
