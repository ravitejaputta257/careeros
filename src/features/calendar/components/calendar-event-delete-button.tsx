"use client";

import { DeleteButton } from "@/components/ui/delete-button";
import { deleteCalendarEventAction } from "@/features/calendar/calendar-actions";

type CalendarEventDeleteButtonProps = {
  eventId: string;
  title: string;
};

export function CalendarEventDeleteButton({ eventId, title }: CalendarEventDeleteButtonProps) {
  return (
    <DeleteButton
      onDelete={() => deleteCalendarEventAction(eventId)}
      confirmMessage={`Delete “${title}”? Its in-app reminder will also be canceled.`}
      successMessage="Event deleted."
      label="Delete"
      redirectTo="/calendar"
    />
  );
}
