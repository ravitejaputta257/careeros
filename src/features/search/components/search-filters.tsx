import Link from "next/link";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  SEARCH_FILTERS,
  SEARCH_FILTER_LABELS,
  SEARCH_MAX_QUERY_LENGTH,
} from "@/features/search/constants";
import type { GlobalSearchQuery } from "@/features/search/types";

type SearchFiltersProps = {
  query: GlobalSearchQuery;
  invalid?: boolean;
};

export function SearchFilters({ query, invalid = false }: SearchFiltersProps) {
  return (
    <form method="get" className="grid gap-4 md:grid-cols-[2fr_1fr_auto] md:items-end">
      <div className="space-y-2">
        <Label htmlFor="q">Search your workspace</Label>
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="q"
            name="q"
            defaultValue={query.q}
            maxLength={SEARCH_MAX_QUERY_LENGTH}
            placeholder="Application, resume, note, roadmap, or DSA problem"
            className="pl-9"
          />
        </div>
        {invalid ? (
          <p role="alert" className="text-sm text-destructive">
            Enter between 2 and {SEARCH_MAX_QUERY_LENGTH} characters.
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="type">Record type</Label>
        <Select id="type" name="type" defaultValue={query.type}>
          {SEARCH_FILTERS.map((type) => (
            <option key={type} value={type}>
              {SEARCH_FILTER_LABELS[type]}
            </option>
          ))}
        </Select>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit">Search</Button>
        <Button asChild variant="ghost">
          <Link href="/search">Reset</Link>
        </Button>
      </div>
    </form>
  );
}
