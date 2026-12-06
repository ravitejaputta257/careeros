"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  approveImpersonationAction,
  requestImpersonationAction,
  startImpersonationAction,
  stopImpersonationAction,
} from "@/features/admin/admin-actions";
import {
  IMPERSONATION_SCOPES,
  MIN_REASON_LENGTH,
} from "@/features/admin/constants";
import { adminLabel } from "@/features/admin/format";
import {
  impersonationApproveSchema,
  impersonationRequestFormSchema,
  type ImpersonationApproveValues,
  type ImpersonationRequestFormValues,
} from "@/features/admin/schemas";
import type { AdminOption } from "@/features/admin/components/support-forms";

const DURATIONS = ["5", "10", "15", "30"] as const;

export function ImpersonationRequestForm({ users }: { users: AdminOption[] }) {
  const router = useRouter();
  const form = useForm<
    z.input<typeof impersonationRequestFormSchema>,
    unknown,
    ImpersonationRequestFormValues
  >({
    resolver: zodResolver(impersonationRequestFormSchema),
    defaultValues: { targetUserId: "", scope: "USER_PROFILE", reason: "", durationMinutes: "15" },
  });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await requestImpersonationAction(values);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    toast.success("Support view request submitted for approval.");
    form.reset();
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Target user"
          htmlFor="impersonation-target"
          error={errors.targetUserId?.message}
        >
          <Select
            id="impersonation-target"
            aria-invalid={Boolean(errors.targetUserId)}
            aria-describedby={errors.targetUserId ? "impersonation-target-error" : undefined}
            {...form.register("targetUserId")}
          >
            <option value="">Choose a user</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.label}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label="Scope" htmlFor="impersonation-scope" error={errors.scope?.message}>
          <Select id="impersonation-scope" {...form.register("scope")}>
            {IMPERSONATION_SCOPES.map((scope) => (
              <option key={scope} value={scope}>
                {adminLabel(scope)}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField
          label="Duration"
          htmlFor="impersonation-duration"
          error={errors.durationMinutes?.message}
          hint="Sessions expire automatically."
        >
          <Select id="impersonation-duration" {...form.register("durationMinutes")}>
            {DURATIONS.map((duration) => (
              <option key={duration} value={duration}>
                {duration} minutes
              </option>
            ))}
          </Select>
        </FormField>
        <FormField
          label="Reason"
          htmlFor="impersonation-reason"
          error={errors.reason?.message}
          hint={`Use at least ${MIN_REASON_LENGTH} characters.`}
          className="sm:col-span-2"
        >
          <Textarea
            id="impersonation-reason"
            rows={3}
            aria-invalid={Boolean(errors.reason)}
            aria-describedby={errors.reason ? "impersonation-reason-error" : undefined}
            {...form.register("reason")}
          />
        </FormField>
      </div>

      <Button type="submit" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Submitting…" : "Request support view"}
      </Button>
    </form>
  );
}

export function ApproveImpersonationForm({ requestId }: { requestId: string }) {
  const router = useRouter();
  const form = useForm<ImpersonationApproveValues>({
    resolver: zodResolver(impersonationApproveSchema),
    defaultValues: { reason: "" },
  });
  const reasonError = form.formState.errors.reason?.message;

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await approveImpersonationAction(requestId, values);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    toast.success("Support view request approved.");
    form.reset();
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <FormField
        label="Approval reason"
        htmlFor={`impersonation-approve-${requestId}`}
        error={reasonError}
        hint={`At least ${MIN_REASON_LENGTH} characters.`}
        className="sm:max-w-xs sm:flex-1"
      >
        <Input
          id={`impersonation-approve-${requestId}`}
          aria-invalid={Boolean(reasonError)}
          aria-describedby={reasonError ? `impersonation-approve-${requestId}-error` : undefined}
          {...form.register("reason")}
        />
      </FormField>
      <Button type="submit" size="sm" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Approving…" : "Approve"}
      </Button>
    </form>
  );
}

export function StartSupportViewButton({
  requestId,
  disabledReason,
}: {
  requestId: string;
  disabledReason?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const handleStart = () => {
    startTransition(async () => {
      const result = await startImpersonationAction(requestId);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      toast.success("Read-only support view started.");
      router.refresh();
    });
  };

  const reasonId = `impersonation-start-note-${requestId}`;

  return (
    <div className="space-y-1">
      <Button
        type="button"
        size="sm"
        onClick={handleStart}
        disabled={pending || Boolean(disabledReason)}
        aria-describedby={disabledReason ? reasonId : undefined}
        title={disabledReason}
      >
        {pending ? "Starting…" : "Start support view"}
      </Button>
      {disabledReason ? (
        <p id={reasonId} className="max-w-xs text-xs text-muted-foreground">
          {disabledReason}
        </p>
      ) : null}
    </div>
  );
}

export function StopSupportViewButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const handleStop = () => {
    startTransition(async () => {
      const result = await stopImpersonationAction();
      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      toast.success("Read-only support view ended.");
      router.refresh();
    });
  };

  return (
    <Button type="button" size="sm" variant="outline" onClick={handleStop} disabled={pending}>
      {pending ? "Ending…" : "Stop support view"}
    </Button>
  );
}
