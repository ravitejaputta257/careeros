import Link from "next/link";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  APPLICATION_SORTS,
  APPLICATION_STAGES,
  APPLICATION_VIEWS,
} from "@/features/applications/constants";
import { applicationHref } from "@/features/applications/format";
import type { ApplicationListQuery } from "@/features/applications/types";
import { humanizeEnum } from "@/lib/format";

export function ApplicationFilters({ query }: { query: ApplicationListQuery }) {
  return (
    <form method="get" className="grid gap-4 md:grid-cols-[2fr_1fr_1fr_1fr_auto] md:items-end">
      <div className="space-y-2">
        <Label htmlFor="q">Search</Label>
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="q"
            name="q"
            defaultValue={query.q}
            maxLength={100}
            placeholder="Company, role, or location"
            className="pl-9"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="stage">Stage</Label>
        <Select id="stage" name="stage" defaultValue={query.stage}>
          <option value="ALL">All stages</option>
          {APPLICATION_STAGES.map((stage) => (
            <option key={stage} value={stage}>
              {humanizeEnum(stage)}
            </option>
          ))}
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="view">View</Label>
        <Select id="view" name="view" defaultValue={query.view}>
          {APPLICATION_VIEWS.map((view) => (
            <option key={view} value={view}>
              {humanizeEnum(view)}
            </option>
          ))}
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="sort">Sort by</Label>
        <Select id="sort" name="sort" defaultValue={query.sort}>
          {APPLICATION_SORTS.map((sort) => (
            <option key={sort} value={sort}>
              {humanizeEnum(sort)}
            </option>
          ))}
        </Select>
      </div>

      <div className="flex items-center gap-2">
        <Button type="submit">Apply</Button>
        <Button asChild variant="ghost">
          <Link href={applicationHref(query, { q: "", stage: "ALL", view: "active", sort: "updated", order: "desc", page: 1 })}>
            Reset
          </Link>
        </Button>
      </div>
    </form>
  );
}
