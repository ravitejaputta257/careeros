import { Badge, type BadgeProps } from "@/components/ui/badge";
import { adminLabel } from "@/features/admin/format";
import { cn } from "@/lib/utils";

const SUCCESS = new Set(["ACTIVE", "RESOLVED", "APPROVED"]);
const WARNING = new Set([
  "SUSPENDED",
  "PAST_DUE",
  "WAITING",
  "PENDING_VERIFICATION",
  "OPEN",
  "DRAFT",
  "PENDING",
]);
const DESTRUCTIVE = new Set([
  "DELETED",
  "CANCELED",
  "CLOSED",
  "EXPIRED",
  "STOPPED",
  "ARCHIVED",
]);
const SECONDARY = new Set([
  "IN_PROGRESS",
  "INACTIVE",
  "TRIALING",
  "INCOMPLETE",
  "PAUSED",
]);

function variantFor(status: string | null | undefined): BadgeProps["variant"] {
  if (!status) return "default";
  if (SUCCESS.has(status)) return "success";
  if (WARNING.has(status)) return "warning";
  if (DESTRUCTIVE.has(status)) return "destructive";
  if (SECONDARY.has(status)) return "secondary";
  return "default";
}

export function StatusBadge({
  status,
  className,
}: {
  status: string | null | undefined;
  className?: string;
}) {
  return (
    <Badge variant={variantFor(status)} className={cn("whitespace-nowrap", className)}>
      {adminLabel(status)}
    </Badge>
  );
}
