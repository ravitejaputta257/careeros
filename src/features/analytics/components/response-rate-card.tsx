import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatPercent } from "@/features/analytics/format";
import type { AnalyticsResponseSummary } from "@/features/analytics/types";

export function ResponseRateCard({ response }: { response: AnalyticsResponseSummary }) {
  const counts = [
    { label: "Eligible", value: response.eligible, hint: "Applied or later; not withdrawn or closed" },
    { label: "Responded", value: response.responded, hint: "Any employer movement or recorded outcome" },
    { label: "No response", value: response.noResponse, hint: "Still applied with no recorded reply" },
    { label: "Rejections", value: response.rejected, hint: "Included in responded, never in no response" },
  ];

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Response rate</CardTitle>
        <CardDescription>Calculated from saved application stages and outcomes.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div>
          <p className="text-4xl font-semibold tabular-nums">{formatPercent(response.rate)}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {response.responded} of {response.eligible} eligible applications
          </p>
        </div>

        <div className="rounded-lg border border-border bg-muted/40 p-3 text-sm">
          <p className="font-medium">Formula</p>
          <p className="mt-1 text-muted-foreground">{response.formula}</p>
          <p className="mt-2 text-muted-foreground">{response.explanation}</p>
        </div>

        <dl className="grid grid-cols-2 gap-3">
          {counts.map((count) => (
            <div key={count.label} className="rounded-lg border border-border p-3">
              <dt className="text-xs font-medium text-muted-foreground">{count.label}</dt>
              <dd className="mt-1">
                <span className="block text-xl font-semibold tabular-nums">{count.value}</span>
                <span className="mt-1 block text-xs text-muted-foreground">{count.hint}</span>
              </dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
