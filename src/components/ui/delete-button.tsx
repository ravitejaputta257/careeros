"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/types/action";

type DeleteButtonProps = {
  onDelete: () => Promise<ActionResult>;
  confirmMessage: string;
  successMessage?: string;
  label?: string;
  redirectTo?: string;
};

export function DeleteButton({
  onDelete,
  confirmMessage,
  successMessage = "Record deleted.",
  label = "Delete",
  redirectTo,
}: DeleteButtonProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleDelete = () => {
    if (!window.confirm(confirmMessage)) return;

    setError(null);
    startTransition(async () => {
      const result = await onDelete();
      if (!result.ok) {
        setError(result.error);
        toast.error(result.error);
        return;
      }

      toast.success(successMessage);
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    });
  };

  return (
    <div className="flex items-center gap-3">
      {error ? (
        <span role="alert" className="text-xs text-destructive">
          {error}
        </span>
      ) : null}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleDelete}
        disabled={pending}
        className="text-destructive hover:text-destructive"
      >
        <Trash2 aria-hidden="true" className="h-4 w-4" />
        {pending ? "Deleting..." : label}
      </Button>
    </div>
  );
}
