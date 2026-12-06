import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SearchFilters } from "@/features/search/components/search-filters";
import { SearchPagination } from "@/features/search/components/search-pagination";
import { SearchResults } from "@/features/search/components/search-results";
import { SEARCH_MIN_QUERY_LENGTH } from "@/features/search/constants";
import { parseGlobalSearchQuery, searchQueryHref } from "@/features/search/query";
import { requireUser } from "@/server/auth/session";
import { emptyGlobalSearchResult, globalSearch } from "@/server/search/search-service";

export const metadata: Metadata = {
  title: "Search",
  description: "Find records across your CareerOS workspace.",
};

type SearchPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const user = await requireUser();
  const { query, invalid } = parseGlobalSearchQuery(await searchParams);
  const results =
    invalid || !query.q
      ? emptyGlobalSearchResult(query)
      : await globalSearch(user.id, query, user.timezone ?? "UTC");

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Search</h1>
        <p className="text-muted-foreground">
          One read-only search across applications, resumes, notes, roadmaps, and DSA problems you
          own.
        </p>
      </header>

      <Card>
        <CardContent className="space-y-4 pt-6">
          <SearchFilters query={query} invalid={invalid} />
          <nav aria-label="Result type filters" className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant={query.type === "ALL" ? "default" : "outline"}>
              <Link href={searchQueryHref(query, { type: "ALL", page: 1 })}>
                All records
                <span className="ml-1.5 tabular-nums">{results.total}</span>
              </Link>
            </Button>
            {results.groups.map((group) => (
              <Button
                asChild
                key={group.type}
                size="sm"
                variant={query.type === group.type ? "default" : "outline"}
              >
                <Link href={searchQueryHref(query, { type: group.type, page: 1 })}>
                  {group.label}
                  <span className="ml-1.5 tabular-nums">{group.count}</span>
                </Link>
              </Button>
            ))}
          </nav>
        </CardContent>
      </Card>

      {invalid || !query.q ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="font-medium">Start with a search term.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Enter at least {SEARCH_MIN_QUERY_LENGTH} characters to search your workspace records.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <SearchResults results={results} />
          {results.total > 0 ? <SearchPagination results={results} /> : null}
        </>
      )}
    </div>
  );
}
