import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { ResumeListItem } from "@/features/resume/types";

export function ResumeTable({ items }: { items: ResumeListItem[] }) {
  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="font-medium">No resumes match this view.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Create your first resume, or clear the search to see everything.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <table className="w-full text-sm">
        <caption className="sr-only">Your resumes</caption>
        <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">
              Resume
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Template
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Versions
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Updated
            </th>
            <th scope="col" className="px-4 py-3 text-right font-medium">
              Open
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {items.map((item) => (
            <tr key={item.id} className="hover:bg-muted/30">
              <td className="px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/resumes/${item.id}`}
                    className="font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {item.name}
                  </Link>
                  {item.isDefault ? <Badge variant="default">Default</Badge> : null}
                </div>
                {item.activeVersionLabel ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Active: {item.activeVersionLabel}
                  </p>
                ) : null}
              </td>
              <td className="px-4 py-3 text-muted-foreground">{item.templateName}</td>
              <td className="px-4 py-3 text-muted-foreground">{item.versionCount}</td>
              <td className="px-4 py-3 text-muted-foreground">{item.updatedLabel}</td>
              <td className="px-4 py-3 text-right">
                <Link
                  href={`/resumes/${item.id}`}
                  aria-label={`Open ${item.name}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
