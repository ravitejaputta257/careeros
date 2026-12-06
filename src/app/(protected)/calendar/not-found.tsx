import Link from "next/link";
import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function CalendarEventNotFound() {
  return (
    <div className="mx-auto max-w-xl">
      <Card>
        <CardHeader>
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-md bg-muted text-muted-foreground">
            <SearchX aria-hidden="true" className="h-5 w-5" />
          </div>
          <CardTitle>Event not found</CardTitle>
          <CardDescription>
            This event does not exist or is no longer in your workspace.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href="/calendar">Back to calendar</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
