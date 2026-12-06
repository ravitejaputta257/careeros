"use client";

import { DeleteButton } from "@/components/ui/delete-button";
import { deleteResumeAction } from "@/features/resume/resume-actions";

export function ResumeDeleteButton({ id, name }: { id: string; name: string }) {
  return (
    <DeleteButton
      onDelete={() => deleteResumeAction(id)}
      confirmMessage={`Delete "${name}" and all its versions? This cannot be undone.`}
      successMessage="Resume deleted."
      label="Delete resume"
      redirectTo="/resumes"
    />
  );
}
