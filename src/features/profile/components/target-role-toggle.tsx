"use client";

import { useState, useTransition, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { setTargetRoleActiveAction } from "@/features/profile/profile-actions";

export function TargetRoleToggle({ id, isActive }: { id: string; isActive: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.checked;
    setError(null);
    startTransition(async () => {
      const result = await setTargetRoleActiveAction(id, next);
      if (!result.ok) {
        setError(result.error);
        toast.error(result.error);
        return;
      }
      toast.success(next ? "Target role activated." : "Target role paused.");
      router.refresh();
    });
  };

  return (
    <div className="flex items-center gap-2">
      <Checkbox
        checked={isActive}
        disabled={pending}
        onChange={handleChange}
        aria-label={`Target role ${isActive ? "active" : "inactive"}`}
      />
      {error ? (
        <span role="alert" className="text-xs text-destructive">
          {error}
        </span>
      ) : null}
    </div>
  );
}
