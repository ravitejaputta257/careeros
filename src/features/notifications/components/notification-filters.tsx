import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Select } from "@/components/ui/select";
import {
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_CATEGORY_LABELS,
} from "@/features/notifications/constants";
import type { NotificationQueryValues } from "@/features/notifications/types";

export function NotificationFilters({ values }: { values: NotificationQueryValues }) {
  return (
    <form method="get" action="/notifications" className="grid gap-4 md:grid-cols-[1fr_1.4fr_auto] md:items-end">
      <FormField label="Status" htmlFor="notification-status">
        <Select id="notification-status" name="status" defaultValue={values.status}>
          <option value="unread">Unread</option>
          <option value="all">All</option>
        </Select>
      </FormField>

      <FormField label="Category" htmlFor="notification-category">
        <Select id="notification-category" name="category" defaultValue={values.category}>
          <option value="all">All categories</option>
          {NOTIFICATION_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {NOTIFICATION_CATEGORY_LABELS[category]}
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
