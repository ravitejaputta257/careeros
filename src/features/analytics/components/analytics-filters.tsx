import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Select } from "@/components/ui/select";
import { ANALYTICS_RANGES, ANALYTICS_RANGE_LABELS } from "@/features/analytics/constants";
import type { AnalyticsQueryValues, AnalyticsRoleOption } from "@/features/analytics/types";

export function AnalyticsFilters({
  values,
  roles,
}: {
  values: AnalyticsQueryValues;
  roles: AnalyticsRoleOption[];
}) {
  return (
    <form method="get" action="/analytics" className="grid gap-4 md:grid-cols-[1fr_1.4fr_auto] md:items-end">
      <FormField label="Date range" htmlFor="analytics-range">
        <Select id="analytics-range" name="range" defaultValue={values.range}>
          {ANALYTICS_RANGES.map((range) => (
            <option key={range} value={range}>
              {ANALYTICS_RANGE_LABELS[range]}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField label="Target role" htmlFor="analytics-role">
        <Select id="analytics-role" name="roleId" defaultValue={values.roleId}>
          <option value="all">All target roles</option>
          {roles.map((role) => (
            <option key={role.id} value={role.id}>
              {role.active ? role.label : `${role.label} (paused)`}
            </option>
          ))}
        </Select>
      </FormField>

      <Button type="submit" className="w-full md:w-auto">
        Apply filters
      </Button>
    </form>
  );
}
