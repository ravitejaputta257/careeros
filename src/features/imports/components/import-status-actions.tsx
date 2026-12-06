"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setImportDraftStatusAction } from "@/features/imports/imports-actions";
import type { ImportDraftStatusValue } from "@/features/imports/constants";

type ImportStatusActionsProps = {
  id: string;
  status: ImportDraftStatusValue;
};

export function ImportStatusActions({ id, status }: ImportStatusActionsProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function update(next: "REVIEW_CONFIRMED" | "REJECTED") {
    setBusy(true);
    try {
      const result = await setImportDraftStatusAction(id, { status: next });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(next === "REVIEW_CONFIRMED" ? "Import confirmed." : "Import rejected.");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        type="button"
        size="sm"
        disabled={busy || status !== "PENDING"}
        onClick={() => void update("REVIEW_CONFIRMED")}
      >
        <Check aria-hidden="true" className="h-4 w-4" />
        Confirm import
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={busy || status !== "PENDING"}
        onClick={() => void update("REJECTED")}
      >
        <X aria-hidden="true" className="h-4 w-4" />
        Reject import
      </Button>
    </div>
  );
}
