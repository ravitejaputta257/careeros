import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DsaProblemForm } from "@/features/dsa/components/dsa-problem-form";
import { getDsaFilterOptions } from "@/server/dsa/dsa-service";
import { requireUser } from "@/server/auth/session";

export const metadata: Metadata = {
  title: "Add DSA problem",
  description: "Track a DSA problem with your own solve state, notes, and revision date.",
};

export default async function NewDsaProblemPage() {
  await requireUser();
  const { topics } = await getDsaFilterOptions();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-2">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href="/dsa">
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            Back to DSA tracker
          </Link>
        </Button>
        <h1 className="text-3xl font-semibold tracking-tight">Add DSA problem</h1>
        <p className="text-muted-foreground">
          Save only what you have practised. CareerOS does not infer a solve from a URL or a visit.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Problem details</CardTitle>
          <CardDescription>
            All fields are private to your workspace and can be changed later.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DsaProblemForm topics={topics} />
        </CardContent>
      </Card>
    </div>
  );
}
