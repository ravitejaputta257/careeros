"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  addSupportMessageAction,
  createSupportCaseAction,
  updateSupportCaseAction,
} from "@/features/admin/admin-actions";
import { MIN_REASON_LENGTH } from "@/features/admin/constants";
import { adminLabel } from "@/features/admin/format";
import { FormError } from "@/features/profile/components/profile-form-ui";
import {
  supportCaseFormSchema,
  supportCaseUpdateSchema,
  supportMessageSchema,
  type SupportCaseFormValues,
  type SupportMessageValues,
} from "@/features/admin/schemas";

export type AdminOption = { id: string; label: string };

const CASE_STATUSES = ["OPEN", "IN_PROGRESS", "WAITING", "RESOLVED", "CLOSED"] as const;
const PRIORITIES = ["0", "1", "2", "3"] as const;

const caseUpdateFormSchema = supportCaseUpdateSchema.extend({
  assignedAdminId: z
    .union([z.literal(""), z.string().uuid("Choose a valid admin.")])
    .transform((value) => (value === "" ? null : value)),
});
type CaseUpdateInput = z.input<typeof caseUpdateFormSchema>;
type CaseUpdateValues = z.output<typeof caseUpdateFormSchema>;

export function CreateSupportCaseForm({ users }: { users: AdminOption[] }) {
  const router = useRouter();
  const form = useForm<z.input<typeof supportCaseFormSchema>, unknown, SupportCaseFormValues>({
    resolver: zodResolver(supportCaseFormSchema),
    defaultValues: { userId: "", subject: "", description: "", priority: "0" },
  });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await createSupportCaseAction(values);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    toast.success(`Support case ${result.data.subject} created.`);
    form.reset();
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="User"
          htmlFor="support-case-user"
          error={errors.userId?.message}
          className="sm:col-span-2"
        >
          <Select
            id="support-case-user"
            aria-invalid={Boolean(errors.userId)}
            aria-describedby={errors.userId ? "support-case-user-error" : undefined}
            {...form.register("userId")}
          >
            <option value="">Choose a user</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.label}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField
          label="Subject"
          htmlFor="support-case-subject"
          error={errors.subject?.message}
          className="sm:col-span-2"
        >
          <Input
            id="support-case-subject"
            aria-invalid={Boolean(errors.subject)}
            aria-describedby={errors.subject ? "support-case-subject-error" : undefined}
            {...form.register("subject")}
          />
        </FormField>
        <FormField
          label="Description"
          htmlFor="support-case-description"
          error={errors.description?.message}
          hint={`Use at least ${MIN_REASON_LENGTH} characters so the team has the full context.`}
          className="sm:col-span-2"
        >
          <Textarea
            id="support-case-description"
            rows={3}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? "support-case-description-error" : undefined}
            {...form.register("description")}
          />
        </FormField>
        <FormField label="Priority" htmlFor="support-case-priority" error={errors.priority?.message}>
          <Select id="support-case-priority" {...form.register("priority")}>
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priority === "0" ? "0 — Lowest" : priority === "3" ? "3 — Highest" : `Priority ${priority}`}
              </option>
            ))}
          </Select>
        </FormField>
      </div>

      <Button type="submit" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Creating…" : "Create support case"}
      </Button>
    </form>
  );
}

export function SupportCaseUpdateForm({
  caseId,
  assignedAdmins,
  status,
  assignedAdminId,
}: {
  caseId: string;
  assignedAdmins: AdminOption[];
  status: string;
  assignedAdminId: string | null;
}) {
  const router = useRouter();
  const initialStatus = CASE_STATUSES.includes(status as (typeof CASE_STATUSES)[number])
    ? (status as (typeof CASE_STATUSES)[number])
    : "OPEN";
  const form = useForm<CaseUpdateInput, unknown, CaseUpdateValues>({
    resolver: zodResolver(caseUpdateFormSchema),
    defaultValues: {
      status: initialStatus,
      assignedAdminId: assignedAdminId ?? "",
      reason: "",
    },
  });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await updateSupportCaseAction(caseId, values);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    toast.success("Support case updated.");
    form.reset({
      status: values.status,
      assignedAdminId: values.assignedAdminId ?? "",
      reason: "",
    });
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Status" htmlFor={`support-status-${caseId}`} error={errors.status?.message}>
          <Select id={`support-status-${caseId}`} {...form.register("status")}>
            {CASE_STATUSES.map((value) => (
              <option key={value} value={value}>
                {adminLabel(value)}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField
          label="Assigned admin"
          htmlFor={`support-assignee-${caseId}`}
          error={errors.assignedAdminId?.message}
        >
          <Select id={`support-assignee-${caseId}`} {...form.register("assignedAdminId")}>
            <option value="">Unassigned</option>
            {assignedAdmins.map((admin) => (
              <option key={admin.id} value={admin.id}>
                {admin.label}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField
          label="Reason"
          htmlFor={`support-update-reason-${caseId}`}
          error={errors.reason?.message}
          hint={`Use at least ${MIN_REASON_LENGTH} characters.`}
          className="sm:col-span-2"
        >
          <Textarea
            id={`support-update-reason-${caseId}`}
            rows={2}
            aria-invalid={Boolean(errors.reason)}
            aria-describedby={errors.reason ? `support-update-reason-${caseId}-error` : undefined}
            {...form.register("reason")}
          />
        </FormField>
      </div>

      <Button type="submit" size="sm" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Saving…" : "Save case update"}
      </Button>
    </form>
  );
}

export function SupportMessageForm({ caseId }: { caseId: string }) {
  const router = useRouter();
  const form = useForm<z.input<typeof supportMessageSchema>, unknown, SupportMessageValues>({
    resolver: zodResolver(supportMessageSchema),
    defaultValues: { body: "", isInternal: false, reason: "" },
  });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await addSupportMessageAction(caseId, values);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    toast.success(values.isInternal ? "Internal note added." : "Reply added.");
    form.reset();
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormError message={errors.root?.message ?? null} />
      <FormField
        label="Message"
        htmlFor={`support-message-body-${caseId}`}
        error={errors.body?.message}
      >
        <Textarea
          id={`support-message-body-${caseId}`}
          rows={4}
          aria-invalid={Boolean(errors.body)}
          aria-describedby={errors.body ? `support-message-body-${caseId}-error` : undefined}
          {...form.register("body")}
        />
      </FormField>
      <div className="flex flex-wrap items-center gap-2">
        <input
          id={`support-message-internal-${caseId}`}
          type="checkbox"
          className="h-4 w-4 rounded border-input"
          {...form.register("isInternal")}
        />
        <Label htmlFor={`support-message-internal-${caseId}`}>
          Internal note — visible only to staff
        </Label>
      </div>
      <FormField
        label="Reason"
        htmlFor={`support-message-reason-${caseId}`}
        error={errors.reason?.message}
        hint={`Use at least ${MIN_REASON_LENGTH} characters.`}
      >
        <Input
          id={`support-message-reason-${caseId}`}
          aria-invalid={Boolean(errors.reason)}
          aria-describedby={errors.reason ? `support-message-reason-${caseId}-error` : undefined}
          {...form.register("reason")}
        />
      </FormField>

      <Button type="submit" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Adding…" : "Add message"}
      </Button>
    </form>
  );
}
