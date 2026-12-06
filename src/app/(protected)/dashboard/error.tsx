"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type DashboardErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function DashboardError({ error, reset }: DashboardErrorProps) {
  useEffect(() => {
    console.error("Dashboard failed to load.", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-xl">
      <Card>
        <CardHeader>
          <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-destructive/12 text-destructive">
            <AlertTriangle aria-hidden="true" className="h-5 w-5" />
          </span>
          <CardTitle>Dashboard unavailable</CardTitle>
          <CardDescription>
            We could not load your workspace overview. Your session is still active.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" onClick={reset}>
            Try again
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
