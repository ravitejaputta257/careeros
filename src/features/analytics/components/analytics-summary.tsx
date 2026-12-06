import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatPercent } from "@/features/analytics/format";
import type { AnalyticsSnapshot } from "@/features/analytics/types";

export function AnalyticsSummary({ snapshot }: { snapshot: AnalyticsSnapshot }) {
  const cards = [
    {
      id: "applications",
      label: "Applications",
      value: String(snapshot.summary.applications),
      hint: snapshot.filters.rangeLabel,
    },
    {
      id: "response",
      label: "Response rate",
      value: formatPercent(snapshot.summary.responded === 0 && snapshot.summary.eligible === 0 ? 0 : snapshot.response.rate),
      hint: `${snapshot.summary.responded} of ${snapshot.summary.eligible} eligible`,
    },
    {
      id: "no-response",
      label: "No response",
      value: String(snapshot.summary.noResponse),
      hint: `${snapshot.summary.rejected} rejection${snapshot.summary.rejected === 1 ? "" : "s"} shown separately`,
    },
    {
      id: "skills",
      label: "Role skills documented",
      value: formatPercent(snapshot.skillProgress.percent),
      hint: `${snapshot.skillProgress.documented} of ${snapshot.skillProgress.total} saved in profile`,
    },
  ];

  return (
    <section aria-label="Analytics summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.id} className="min-w-0">
          <CardHeader className="space-y-1.5 pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">{card.label}</CardTitle>
            <CardDescription className="text-2xl font-semibold tabular-nums text-foreground">
              {card.value}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">{card.hint}</p>
          </CardContent>
        </Card>
      ))}
    </section>
  );
}
