import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function NotFound() {
  return (
    <main id="main-content" className="container flex min-h-[70vh] items-center justify-center py-16">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-md bg-muted text-muted-foreground">
            <SearchX aria-hidden="true" className="h-5 w-5" />
          </div>
          <CardTitle>Page not found</CardTitle>
          <CardDescription>
            This page does not exist or has moved. Return to the homepage to continue.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <a href="/">Go to homepage</a>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
