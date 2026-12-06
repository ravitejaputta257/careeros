import Link from "next/link";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  TARGET_ROLE_ACTIVE_FILTERS,
  TARGET_ROLE_ORDERS,
  TARGET_ROLE_SORTS,
} from "@/features/profile/constants";
import { targetRoleHref } from "@/features/profile/query";
import type { TargetRoleListQuery } from "@/features/profile/types";
import { humanizeEnum } from "@/lib/format";

export function TargetRoleFilters({ query }: { query: TargetRoleListQuery }) {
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
            placeholder="Role title, description, or location"
            className="pl-9"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="active">Status</Label>
        <Select id="active" name="active" defaultValue={query.active}>
          {TARGET_ROLE_ACTIVE_FILTERS.map((active) => (
            <option key={active} value={active}>
              {humanizeEnum(active)}
            </option>
          ))}
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="sort">Sort by</Label>
        <Select id="sort" name="sort" defaultValue={query.sort}>
          {TARGET_ROLE_SORTS.map((sort) => (
            <option key={sort} value={sort}>
              {humanizeEnum(sort)}
            </option>
          ))}
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="order">Order</Label>
        <Select id="order" name="order" defaultValue={query.order}>
          {TARGET_ROLE_ORDERS.map((order) => (
            <option key={order} value={order}>
              {humanizeEnum(order)}
            </option>
          ))}
        </Select>
      </div>

      <div className="flex items-center gap-2">
        <Button type="submit">Apply</Button>
        <Button asChild variant="ghost">
          <Link
            href={targetRoleHref(query, {
              q: "",
              active: "all",
              sort: "updated",
              order: "desc",
              page: 1,
            })}
          >
            Reset
          </Link>
        </Button>
      </div>
    </form>
  );
}
