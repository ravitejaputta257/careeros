import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { COMPLETION_ITEMS } from "@/features/profile/constants";
import { completionMessage } from "@/features/profile/format";
import type { CompletenessItem } from "@/features/profile/types";
import { cn } from "@/lib/utils";

export function ProfileCompleteness({ items }: { items: CompletenessItem[] }) {
  const percent = items.reduce((total, item) => total + (item.complete ? item.weight : 0), 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile completeness</CardTitle>
        <CardDescription>{completionMessage(percent)}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div
          role="progressbar"
          aria-label="Profile completeness"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="h-2 w-full overflow-hidden rounded-full bg-muted"
        >
          <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
        </div>
        <ul className="grid gap-2 sm:grid-cols-2">
          {COMPLETION_ITEMS.map((definition) => {
            const item = items.find((candidate) => candidate.id === definition.id);
            const complete = item?.complete ?? false;

            return (
              <li
                key={definition.id}
                className="flex items-start justify-between gap-3 rounded-md border border-border px-3 py-2 text-sm"
              >
                <span className="font-medium">{definition.label}</span>
                <span
                  className={cn(
                    "shrink-0 text-xs font-medium",
                    complete ? "text-success" : "text-muted-foreground",
                  )}
                >
                  {complete ? "Added" : "To add"}
                </span>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
