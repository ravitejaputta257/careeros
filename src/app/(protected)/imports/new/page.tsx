import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ImportForm } from "@/features/imports/components/import-form";

export const metadata: Metadata = {
  title: "Paste job description",
  description: "Save a pasted job description as a private import draft for review.",
};

export default function NewImportPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/imports">
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          Back to imports
        </Link>
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>Paste a job description</CardTitle>
          <CardDescription>
            The text stays in a private draft until you confirm it. Nothing is sent, parsed by an
            external service, or submitted to an employer.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ImportForm />
        </CardContent>
      </Card>
    </div>
  );
}
