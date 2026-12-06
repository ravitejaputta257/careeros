import Link from "next/link";
import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function AdminNotFound() {
  return (
    <div className="mx-auto max-w-xl">
      <Card>
        <CardHeader>
          <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-md bg-muted text-muted-foreground">
            <SearchX aria-hidden="true" className="h-5 w-5" />
          </span>
          <CardTitle>Record not found</CardTitle>
          <CardDescription>
            This admin record does not exist or is no longer available.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href="/admin">Back to admin console</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/admin/users">Browse users</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
