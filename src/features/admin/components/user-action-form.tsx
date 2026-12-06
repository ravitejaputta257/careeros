"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { applyUserActionAction } from "@/features/admin/admin-actions";
import { MIN_REASON_LENGTH, USER_ACTION_VALUES } from "@/features/admin/constants";
import { FormError } from "@/features/profile/components/profile-form-ui";
import {
  userActionFormSchema,
  type UserActionFormValues,
} from "@/features/admin/schemas";
import { adminLabel } from "@/features/admin/format";

const ACTION_HELP: Record<(typeof USER_ACTION_VALUES)[number], string> = {
  SUSPEND: "Ends all active sessions and blocks access until the account is restored.",
  RESTORE: "Reactivates the account and clears a previous soft deletion.",
  SOFT_DELETE: "Hides the account and ends all sessions. Requires a super admin.",
};

export function UserActionForm({
  userId,
  canManage,
}: {
  userId: string;
  canManage: boolean;
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<UserActionFormValues>({
    resolver: zodResolver(userActionFormSchema),
    defaultValues: { action: "SUSPEND", reason: "" },
  });
  const action = form.watch("action");
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async (values) => {
    const confirmation =
      values.action === "SOFT_DELETE"
        ? "Soft-delete this account? All of its sessions will be ended."
        : `${adminLabel(values.action)} this account? All of its sessions will be ended.`;

    if (!window.confirm(confirmation)) return;

    setFormError(null);
    const result = await applyUserActionAction(userId, values);
    if (!result.ok) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }

    toast.success("Account status updated.");
    form.reset({ action: "SUSPEND", reason: "" });
    router.refresh();
  });

  if (!canManage) {
    return (
      <p className="rounded-md border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
        Your role can review accounts, but only an admin or super admin can change account status.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormError message={formError} />
      <FormField
        label="Action"
        htmlFor="admin-user-action"
        error={errors.action?.message}
        hint={ACTION_HELP[action]}
      >
        <Select
          id="admin-user-action"
          aria-invalid={Boolean(errors.action)}
          aria-describedby={errors.action ? "admin-user-action-error" : undefined}
          {...form.register("action")}
        >
          {USER_ACTION_VALUES.map((value) => (
            <option key={value} value={value}>
              {adminLabel(value)}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField
        label="Reason"
        htmlFor="admin-user-action-reason"
        error={errors.reason?.message}
        hint={`Use at least ${MIN_REASON_LENGTH} characters. This is written to the audit log.`}
      >
        <Textarea
          id="admin-user-action-reason"
          rows={3}
          aria-invalid={Boolean(errors.reason)}
          aria-describedby={errors.reason ? "admin-user-action-reason-error" : undefined}
          {...form.register("reason")}
        />
      </FormField>

      <Button type="submit" variant={action === "RESTORE" ? "default" : "destructive"} disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Saving…" : `Confirm ${adminLabel(action)}`}
      </Button>
    </form>
  );
}
