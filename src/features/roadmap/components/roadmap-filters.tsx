import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Select } from "@/components/ui/select";
import {
  ROADMAP_ROLE_FILTERS,
  ROADMAP_ROLE_LABELS,
  type RoadmapRoleFilter,
  type RoadmapRoleKey,
} from "@/features/roadmap/constants";
import { roadmapQueryHref } from "@/features/roadmap/query";

export function RoadmapFilters({ role }: { role: RoadmapRoleFilter }) {
  return (
    <form method="get" action="/roadmap" className="flex flex-col gap-4 sm:flex-row sm:items-end">
      <FormField label="Target role" htmlFor="roadmap-role" className="sm:max-w-xs sm:flex-1">
        <Select id="roadmap-role" name="role" defaultValue={role}>
          {ROADMAP_ROLE_FILTERS.map((value) => (
            <option key={value} value={value}>
              {value === "ALL"
                ? "All curated roles"
                : ROADMAP_ROLE_LABELS[value as RoadmapRoleKey]}
            </option>
          ))}
        </Select>
      </FormField>
      <Button type="submit" variant="outline">
        Apply filter
      </Button>
      {role !== "ALL" ? (
        <Button asChild variant="ghost">
          <a href={roadmapQueryHref("ALL")}>Clear</a>
        </Button>
      ) : null}
    </form>
  );
}
