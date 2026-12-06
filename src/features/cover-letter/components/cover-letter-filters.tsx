import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  COVER_LETTER_STATUSES,
  COVER_LETTER_STATUS_LABELS,
} from "@/features/cover-letter/constants";
import type { CoverLetterListQueryValues } from "@/features/cover-letter/schemas";

export function CoverLetterFilters({ query }: { query: CoverLetterListQueryValues }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <form action="/cover-letters" method="get" className="grid gap-4 sm:grid-cols-[1fr_200px_auto] sm:items-end">
          <FormField label="Search drafts" htmlFor="cover-letter-search">
            <Input
              id="cover-letter-search"
              name="q"
              defaultValue={query.q}
              maxLength={120}
              placeholder="Title, role, or draft text"
            />
          </FormField>
          <FormField label="Status" htmlFor="cover-letter-status">
            <Select id="cover-letter-status" name="status" defaultValue={query.status}>
              <option value="ALL">All statuses</option>
              {COVER_LETTER_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {COVER_LETTER_STATUS_LABELS[status]}
                </option>
              ))}
            </Select>
          </FormField>
          <div className="flex gap-2">
            <Button type="submit">Apply</Button>
            <Button type="button" variant="outline" asChild>
              <Link href="/cover-letters">Reset</Link>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
