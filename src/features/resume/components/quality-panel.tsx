import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { QualityFinding } from "@/features/resume/types";

export function QualityPanel({ findings }: { findings: QualityFinding[] }) {
  const warnings = findings.filter((finding) => finding.severity === "warning").length;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle>Content quality checks</CardTitle>
          {warnings > 0 ? (
            <Badge variant="warning">{warnings} to review</Badge>
          ) : (
            <Badge variant="success">No warnings</Badge>
          )}
        </div>
        <CardDescription>
          Deterministic checks for clarity, dates, weak bullets, and unsupported claims.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {findings.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nothing to review. This resume is ready for a final human read.
          </p>
        ) : (
          <ul className="space-y-3">
            {findings.map((finding) => (
              <li key={finding.id} className="flex items-start gap-3 text-sm">
                <Badge
                  variant={finding.severity === "warning" ? "warning" : "outline"}
                  className="mt-0.5 shrink-0"
                >
                  {finding.severity === "warning" ? "Review" : "Tip"}
                </Badge>
                <span>{finding.message}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
