import Link from "next/link";
import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function DsaNotFound() {
  return (
    <div className="mx-auto max-w-xl">
      <Card>
        <CardHeader>
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-md bg-muted text-muted-foreground">
            <SearchX aria-hidden="true" className="h-5 w-5" />
          </div>
          <CardTitle>DSA problem not found</CardTitle>
          <CardDescription>
            This problem is unavailable, was deleted, or does not belong to your workspace.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href="/dsa">Back to DSA tracker</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
