import Link from "next/link";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  INTERVIEW_SESSION_MODES,
  INTERVIEW_SESSION_MODE_LABELS,
  INTERVIEW_SESSION_STATUSES,
  INTERVIEW_SESSION_STATUS_LABELS,
} from "@/features/interview/constants";
import { sessionQueryHref } from "@/features/interview/query";
import type { InterviewSessionListQueryValues } from "@/features/interview/schemas";

export function SessionFilters({ query }: { query: InterviewSessionListQueryValues }) {
  return (
    <form method="get" className="grid gap-4 md:grid-cols-[2fr_1fr_1fr_auto] md:items-end">
      <div className="space-y-2">
        <Label htmlFor="session-q">Search</Label>
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="session-q"
            name="q"
            defaultValue={query.q}
            maxLength={120}
            placeholder="Title, company, or question"
            className="pl-9"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="session-status">Status</Label>
        <Select id="session-status" name="status" defaultValue={query.status}>
          <option value="ALL">All statuses</option>
          {INTERVIEW_SESSION_STATUSES.map((status) => (
            <option key={status} value={status}>
              {INTERVIEW_SESSION_STATUS_LABELS[status]}
            </option>
          ))}
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="session-mode">Mode</Label>
        <Select id="session-mode" name="mode" defaultValue={query.mode}>
          <option value="ALL">All modes</option>
          {INTERVIEW_SESSION_MODES.map((mode) => (
            <option key={mode} value={mode}>
              {INTERVIEW_SESSION_MODE_LABELS[mode]}
            </option>
          ))}
        </Select>
      </div>

      <div className="flex items-center gap-2">
        <Button type="submit">Apply</Button>
        <Button asChild variant="ghost">
          <Link
            href={sessionQueryHref(query, { q: "", status: "ALL", mode: "ALL", page: 1 })}
          >
            Reset
          </Link>
        </Button>
      </div>
    </form>
  );
}
