"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { DSA_STATUSES, DSA_STATUS_LABELS } from "@/features/dsa/constants";
import { setDsaProblemStatusAction } from "@/features/dsa/dsa-actions";
import {
  dsaStatusUpdateSchema,
  type DsaStatusUpdateValues,
} from "@/features/dsa/schemas";
import type { DsaProblemDetail } from "@/features/dsa/types";
import { FormError } from "@/features/profile/components/profile-form-ui";

export function DsaStatusForm({
  problemId,
  problem,
  onSaved,
}: {
  problemId: string;
  problem: DsaProblemDetail;
  onSaved?: (problem: DsaProblemDetail) => void;
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  type FormInput = z.input<typeof dsaStatusUpdateSchema>;

  const form = useForm<FormInput, unknown, DsaStatusUpdateValues>({
    resolver: zodResolver(dsaStatusUpdateSchema),
    defaultValues: {
      status: problem.status,
      solvedAt: problem.solvedAtIso ? problem.solvedAtIso.slice(0, 10) : "",
    },
  });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const result = await setDsaProblemStatusAction(problemId, values);
    if (!result.ok) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }
    toast.success("Solve state saved.");
    onSaved?.(result.data);
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormError message={formError} />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Solve state" htmlFor="dsa-quick-status" error={errors.status?.message}>
          <Select id="dsa-quick-status" {...form.register("status")}>
            {DSA_STATUSES.map((status) => (
              <option key={status} value={status}>
                {DSA_STATUS_LABELS[status]}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField
          label="Date solved"
          htmlFor="dsa-quick-solved-at"
          error={errors.solvedAt?.message}
          hint="Only for Solved or Mastered."
        >
          <Input
            id="dsa-quick-solved-at"
            type="date"
            aria-invalid={Boolean(errors.solvedAt)}
            aria-describedby={errors.solvedAt ? "dsa-quick-solved-at-error" : undefined}
            {...form.register("solvedAt")}
          />
        </FormField>
      </div>
      <Button type="submit" size="sm" disabled={form.formState.isSubmitting}>
        <ArrowRight aria-hidden="true" className="h-4 w-4" />
        {form.formState.isSubmitting ? "Saving…" : "Save status"}
      </Button>
    </form>
  );
}
