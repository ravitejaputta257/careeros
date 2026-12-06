"use client";

import { DeleteButton } from "@/components/ui/delete-button";
import { deleteTargetRoleAction } from "@/features/profile/profile-actions";

export function TargetRoleDeleteButton({ id, title }: { id: string; title: string }) {
  return (
    <DeleteButton
      onDelete={() => deleteTargetRoleAction(id)}
      confirmMessage={`Delete "${title}"? Applications linked to it will keep their details.`}
      successMessage="Target role deleted."
      redirectTo="/target-roles"
    />
  );
}
