"use client";

import { useCallback, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { AuthActionResult } from "@/features/auth/auth-actions";

export function useAuthFormAction() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const run = useCallback(
    (action: () => Promise<AuthActionResult>, successMessage: string) => {
      setError(null);

      startTransition(async () => {
        const result = await action();

        if (!result.ok) {
          setError(result.error);
          toast.error(result.error);
          return;
        }

        toast.success(successMessage);
        router.replace("/dashboard");
        router.refresh();
      });
    },
    [router],
  );

  return { error, isPending, run };
}
