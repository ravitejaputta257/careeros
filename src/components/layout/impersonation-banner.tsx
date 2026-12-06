import { Eye, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { stopImpersonationFormAction } from "@/features/admin/admin-actions";
import type { ImpersonationActiveView } from "@/features/admin/types";

export function ImpersonationBanner({ view }: { view: ImpersonationActiveView }) {
  return (
    <div
      role="status"
      className="flex flex-col gap-3 border-b border-warning/30 bg-warning/12 px-4 py-3 text-sm text-foreground sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex min-w-0 items-start gap-3">
        <Eye aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
        <p className="min-w-0">
          <span className="font-semibold">Read-only support view is active.</span>{" "}
          You are viewing <span className="font-medium">{view.targetEmail}</span> with{" "}
          {view.scopeLabel} access until {view.expiresLabel}. No writes, approvals, emails, or
          submissions are possible while this banner is visible.
        </p>
      </div>
      <form action={stopImpersonationFormAction}>
        <Button type="submit" variant="outline" size="sm" className="shrink-0">
          <LogOut aria-hidden="true" className="h-4 w-4" />
          Exit support view
        </Button>
      </form>
    </div>
  );
}
