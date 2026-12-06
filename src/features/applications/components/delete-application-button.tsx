"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteApplicationAction } from "@/features/applications/application-actions";

export function DeleteApplicationButton({ id }: { id: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleDelete = () => {
    const confirmed = window.confirm(
      "Delete this application? It will be hidden from your workspace.",
    );
    if (!confirmed) return;

    setError(null);
    startTransition(async () => {
      const result = await deleteApplicationAction(id);
      if (!result.ok) {
        setError(result.error);
        toast.error(result.error);
        return;
      }

      toast.success("Application deleted.");
      router.push("/applications");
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
        {pending ? "Deleting..." : "Delete"}
      </Button>
    </div>
  );
}
