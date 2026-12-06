import { FormField } from "@/components/ui/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { RESUME_ORDERS, RESUME_SORTS } from "@/features/resume/constants";
import type { ResumeListQuery } from "@/features/resume/types";

export function ResumeFilters({ query }: { query: ResumeListQuery }) {
  return (
    <form method="get" action="/resumes" className="grid gap-4 sm:grid-cols-[1fr_auto_auto_auto]">
      <FormField label="Search" htmlFor="resume-search">
        <Input
          id="resume-search"
          name="q"
          defaultValue={query.q}
          placeholder="Search resumes"
          maxLength={100}
        />
      </FormField>
      <FormField label="Sort by" htmlFor="resume-sort">
        <Select id="resume-sort" name="sort" defaultValue={query.sort}>
          {RESUME_SORTS.map((sort) => (
            <option key={sort} value={sort}>
              {sort[0]?.toUpperCase()}{sort.slice(1)}
            </option>
          ))}
        </Select>
      </FormField>
      <FormField label="Order" htmlFor="resume-order">
        <Select id="resume-order" name="order" defaultValue={query.order}>
          {RESUME_ORDERS.map((order) => (
            <option key={order} value={order}>
              {order === "asc" ? "Ascending" : "Descending"}
            </option>
          ))}
        </Select>
      </FormField>
      <div className="flex items-end">
        <Button type="submit" variant="outline" className="w-full">
          Apply
        </Button>
      </div>
    </form>
  );
}
