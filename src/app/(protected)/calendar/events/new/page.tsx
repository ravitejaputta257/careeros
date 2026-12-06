import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CalendarEventForm } from "@/features/calendar/components/calendar-event-form";
import { requireUser } from "@/server/auth/session";

export const metadata: Metadata = {
  title: "New calendar event",
  description: "Create a personal career event with an optional in-app reminder.",
};

export default async function NewCalendarEventPage() {
  const user = await requireUser();
  const timeZone = user.timezone ?? "UTC";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/calendar">
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          Back to calendar
        </Link>
      </Button>

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">New event</CardTitle>
          <CardDescription>
            Add a personal deadline, interview preparation block, or follow-up task.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CalendarEventForm timeZone={timeZone} />
        </CardContent>
      </Card>
    </div>
  );
}
