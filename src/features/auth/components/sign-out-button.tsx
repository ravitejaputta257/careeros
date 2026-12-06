"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { signOutCurrentSession } from "@/features/auth/auth-actions";
import { cn } from "@/lib/utils";

type SignOutButtonProps = {
  compact?: boolean;
  className?: string;
};

export function SignOutButton({ compact = false, className }: SignOutButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleSignOut = () => {
    setError(null);

    startTransition(async () => {
      const result = await signOutCurrentSession();

      if (!result.ok) {
        setError(result.error);
        toast.error(result.error);
        return;
      }

      toast.success("Signed out.");
      router.replace("/sign-in");
      router.refresh();
    });
  };

  return (
    <div className={cn("flex items-center gap-3", className)}>
      {error ? (
        <span role="alert" className={cn("text-xs text-destructive", compact && "sr-only")}>
          {error}
        </span>
      ) : null}
      <Button
        type="button"
        variant={compact ? "ghost" : "outline"}
        size={compact ? "icon" : "sm"}
        onClick={handleSignOut}
        disabled={isPending}
        aria-label={compact ? "Sign out" : undefined}
        title={compact ? "Sign out" : undefined}
      >
        <LogOut aria-hidden="true" className="h-4 w-4" />
        {compact ? null : <span>{isPending ? "Signing out..." : "Sign out"}</span>}
      </Button>
    </div>
  );
}
