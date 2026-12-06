import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function ImportNotFound() {
  return (
    <div className="mx-auto max-w-3xl">
      <Card>
        <CardContent className="flex flex-col items-center gap-3 px-6 py-14 text-center">
          <FileQuestion aria-hidden="true" className="h-8 w-8 text-muted-foreground" />
          <div className="space-y-1">
            <h1 className="text-xl font-semibold tracking-tight">Import draft not found</h1>
            <p className="text-sm text-muted-foreground">
              This draft may have been removed or belongs to another workspace.
            </p>
          </div>
          <Button asChild>
            <Link href="/imports">Back to imports</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
