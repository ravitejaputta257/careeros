import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  IMPORT_ORDER_LABELS,
  IMPORT_ORDERS,
  IMPORT_SORT_LABELS,
  IMPORT_SORTS,
  IMPORT_STATUS_FILTER_LABELS,
  IMPORT_STATUS_FILTERS,
  type ImportOrder,
  type ImportSort,
  type ImportStatusFilter,
} from "@/features/imports/constants";
import { importQueryHref } from "@/features/imports/query";

type ImportFiltersProps = {
  status: ImportStatusFilter;
  q: string | null;
  sort: ImportSort;
  order: ImportOrder;
};

export function ImportFilters({ status, q, sort, order }: ImportFiltersProps) {
  const hasFilters = Boolean(
    status !== "ALL" || q || sort !== "updated" || order !== "desc",
  );

  return (
    <form method="get" action="/imports" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <FormField label="Status" htmlFor="imports-status">
        <Select id="imports-status" name="status" defaultValue={status}>
          {IMPORT_STATUS_FILTERS.map((value) => (
            <option key={value} value={value}>
              {IMPORT_STATUS_FILTER_LABELS[value]}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField label="Title contains" htmlFor="imports-search">
        <Input
          id="imports-search"
          name="q"
          defaultValue={q ?? ""}
          maxLength={255}
          placeholder="Search by draft title"
        />
      </FormField>

      <FormField label="Sort by" htmlFor="imports-sort">
        <Select id="imports-sort" name="sort" defaultValue={sort}>
          {IMPORT_SORTS.map((value) => (
            <option key={value} value={value}>
              {IMPORT_SORT_LABELS[value]}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField label="Order" htmlFor="imports-order">
        <Select id="imports-order" name="order" defaultValue={order}>
          {IMPORT_ORDERS.map((value) => (
            <option key={value} value={value}>
              {IMPORT_ORDER_LABELS[value]}
            </option>
          ))}
        </Select>
      </FormField>

      <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4">
        <Button type="submit">Apply filters</Button>
        {hasFilters ? (
          <Button asChild variant="ghost">
            <Link href={importQueryHref()}>Clear</Link>
          </Button>
        ) : null}
      </div>
    </form>
  );
}
