import Link from "next/link";
import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function RoadmapNotFound() {
  return (
    <div className="mx-auto max-w-xl">
      <Card>
        <CardHeader>
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-md bg-muted text-muted-foreground">
            <SearchX aria-hidden="true" className="h-5 w-5" />
          </div>
          <CardTitle>Roadmap not found</CardTitle>
          <CardDescription>
            This roadmap is not in the curated catalogue or is no longer active.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href="/roadmap">Back to learning roadmap</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
