import { revalidatePath } from "next/cache";

export function revalidateCalendarPaths(eventId?: string): void {
  revalidatePath("/calendar");
  revalidatePath("/dashboard");
  if (eventId) revalidatePath(`/calendar/events/${eventId}`);
}
