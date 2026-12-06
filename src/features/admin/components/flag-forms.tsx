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
  createFlagAction,
  createFlagRuleAction,
  deleteFlagRuleAction,
  setFlagStatusAction,
} from "@/features/admin/admin-actions";
import { FLAG_SCOPES, MIN_REASON_LENGTH } from "@/features/admin/constants";
import { adminLabel } from "@/features/admin/format";
import { FormError } from "@/features/profile/components/profile-form-ui";
import {
  flagFormSchema,
  flagRuleDeleteSchema,
  flagRuleFormSchema,
  type FlagFormValues,
  type FlagRuleDeleteValues,
  type FlagRuleFormValues,
} from "@/features/admin/schemas";

const FLAG_STATUSES = ["DRAFT", "ACTIVE", "INACTIVE"] as const;
const STATUS_ACTIONS = ["ACTIVE", "INACTIVE", "ARCHIVED"] as const;

const flagStatusFormSchema = z.object({
  status: z.enum(STATUS_ACTIONS),
  reason: flagRuleDeleteSchema.shape.reason,
});
type FlagStatusFormInput = z.input<typeof flagStatusFormSchema>;
type FlagStatusFormValues = z.output<typeof flagStatusFormSchema>;

const REASON_HINT = `Use at least ${MIN_REASON_LENGTH} characters. The justification is written to the audit log.`;

export function CreateFlagForm() {
  const router = useRouter();
  const form = useForm<z.input<typeof flagFormSchema>, unknown, FlagFormValues>({
    resolver: zodResolver(flagFormSchema),
    defaultValues: {
      key: "",
      description: "",
      status: "DRAFT",
      defaultEnabled: false,
      reason: "",
    },
  });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await createFlagAction(values);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    toast.success(`Feature flag ${result.data.key} created.`);
    form.reset();
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormError message={errors.root?.message ?? null} />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Key" htmlFor="admin-flag-key" error={errors.key?.message} hint="Uppercase letters, numbers, and underscores.">
          <Input
            id="admin-flag-key"
            aria-invalid={Boolean(errors.key)}
            aria-describedby={errors.key ? "admin-flag-key-error" : undefined}
            {...form.register("key")}
          />
        </FormField>
        <FormField label="Status" htmlFor="admin-flag-status" error={errors.status?.message}>
          <Select id="admin-flag-status" {...form.register("status")}>
            {FLAG_STATUSES.map((status) => (
              <option key={status} value={status}>
                {adminLabel(status)}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField
          label="Description"
          htmlFor="admin-flag-description"
          error={errors.description?.message}
          className="sm:col-span-2"
        >
          <Textarea
            id="admin-flag-description"
            rows={2}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? "admin-flag-description-error" : undefined}
            {...form.register("description")}
          />
        </FormField>
        <FormField
          label="Reason"
          htmlFor="admin-flag-reason"
          error={errors.reason?.message}
          hint={REASON_HINT}
          className="sm:col-span-2"
        >
          <Textarea
            id="admin-flag-reason"
            rows={2}
            aria-invalid={Boolean(errors.reason)}
            aria-describedby={errors.reason ? "admin-flag-reason-error" : undefined}
            {...form.register("reason")}
          />
        </FormField>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          id="admin-flag-default-enabled"
          type="checkbox"
          className="h-4 w-4 rounded border-input"
          {...form.register("defaultEnabled")}
        />
        <Label htmlFor="admin-flag-default-enabled">Enabled by default when no rule matches</Label>
      </div>

      <Button type="submit" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Creating…" : "Create feature flag"}
      </Button>
    </form>
  );
}

export function FlagStatusButton({ flagId, status }: { flagId: string; status: string }) {
  const router = useRouter();
  const initialStatus = STATUS_ACTIONS.includes(status as (typeof STATUS_ACTIONS)[number])
    ? (status as (typeof STATUS_ACTIONS)[number])
    : "ACTIVE";
  const form = useForm<FlagStatusFormInput, unknown, FlagStatusFormValues>({
    resolver: zodResolver(flagStatusFormSchema),
    defaultValues: { status: initialStatus, reason: "" },
  });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await setFlagStatusAction(flagId, values.status, values.reason);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    toast.success("Feature flag status updated.");
    form.reset({ status: values.status, reason: "" });
    router.refresh();
  });

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="grid items-end gap-3 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_auto]"
    >
      <FormField label="New status" htmlFor={`flag-status-${flagId}`} error={errors.status?.message}>
        <Select id={`flag-status-${flagId}`} {...form.register("status")}>
          {STATUS_ACTIONS.map((value) => (
            <option key={value} value={value}>
              {adminLabel(value)}
            </option>
          ))}
        </Select>
      </FormField>
      <FormField
        label="Reason"
        htmlFor={`flag-status-reason-${flagId}`}
        error={errors.reason?.message}
        hint={`At least ${MIN_REASON_LENGTH} characters.`}
      >
        <Input
          id={`flag-status-reason-${flagId}`}
          aria-invalid={Boolean(errors.reason)}
          aria-describedby={errors.reason ? `flag-status-reason-${flagId}-error` : undefined}
          {...form.register("reason")}
        />
      </FormField>
      <Button type="submit" size="sm" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Saving…" : "Update status"}
      </Button>
    </form>
  );
}

export function FlagRuleForm({ flagId }: { flagId: string }) {
  const router = useRouter();
  const form = useForm<z.input<typeof flagRuleFormSchema>, unknown, FlagRuleFormValues>({
    resolver: zodResolver(flagRuleFormSchema),
    defaultValues: { scope: "GLOBAL", scopeValue: "global", enabled: false, reason: "" },
  });
  const errors = form.formState.errors;
  const scope = form.watch("scope");

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await createFlagRuleAction(flagId, values);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    toast.success("Rule added to the feature flag.");
    form.reset({ scope: "GLOBAL", scopeValue: "global", enabled: false, reason: "" });
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Scope" htmlFor={`flag-rule-scope-${flagId}`} error={errors.scope?.message}>
          <Select id={`flag-rule-scope-${flagId}`} {...form.register("scope")}>
            {FLAG_SCOPES.map((value) => (
              <option key={value} value={value}>
                {adminLabel(value)}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField
          label="Scope value"
          htmlFor={`flag-rule-value-${flagId}`}
          error={errors.scopeValue?.message}
          hint={scope === "GLOBAL" ? "GLOBAL rules use the value “global”." : "Plan key, workspace ID, user ID, or environment name."}
        >
          <Input
            id={`flag-rule-value-${flagId}`}
            aria-invalid={Boolean(errors.scopeValue)}
            aria-describedby={errors.scopeValue ? `flag-rule-value-${flagId}-error` : undefined}
            {...form.register("scopeValue")}
          />
        </FormField>
        <FormField
          label="Reason"
          htmlFor={`flag-rule-reason-${flagId}`}
          error={errors.reason?.message}
          hint={REASON_HINT}
          className="sm:col-span-2"
        >
          <Textarea
            id={`flag-rule-reason-${flagId}`}
            rows={2}
            aria-invalid={Boolean(errors.reason)}
            aria-describedby={errors.reason ? `flag-rule-reason-${flagId}-error` : undefined}
            {...form.register("reason")}
          />
        </FormField>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          id={`flag-rule-enabled-${flagId}`}
          type="checkbox"
          className="h-4 w-4 rounded border-input"
          {...form.register("enabled")}
        />
        <Label htmlFor={`flag-rule-enabled-${flagId}`}>Enabled for this scope</Label>
      </div>

      <Button type="submit" size="sm" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Adding…" : "Add rule"}
      </Button>
    </form>
  );
}

export function DeleteFlagRuleButton({
  flagId,
  ruleId,
}: {
  flagId: string;
  ruleId: string;
}) {
  const router = useRouter();
  const form = useForm<FlagRuleDeleteValues>({
    resolver: zodResolver(flagRuleDeleteSchema),
    defaultValues: { reason: "" },
  });
  const reasonError = form.formState.errors.reason?.message;

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await deleteFlagRuleAction(flagId, ruleId, values);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    toast.success("Rule removed.");
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <FormField
        label="Reason for removal"
        htmlFor={`flag-rule-delete-${ruleId}`}
        error={reasonError}
        hint={`At least ${MIN_REASON_LENGTH} characters.`}
        className="sm:max-w-xs sm:flex-1"
      >
        <Input
          id={`flag-rule-delete-${ruleId}`}
          aria-invalid={Boolean(reasonError)}
          aria-describedby={reasonError ? `flag-rule-delete-${ruleId}-error` : undefined}
          {...form.register("reason")}
        />
      </FormField>
      <Button type="submit" size="sm" variant="destructive" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Removing…" : "Remove rule"}
      </Button>
    </form>
  );
}
