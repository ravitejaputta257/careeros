"use client";

import { useEffect, useState, useTransition, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { changeStageAction } from "@/features/applications/application-actions";
import { APPLICATION_STAGES, type ApplicationStageValue } from "@/features/applications/constants";
import { humanizeEnum } from "@/lib/format";

type StageControlProps = {
  id: string;
  stage: ApplicationStageValue;
};

export function StageControl({ id, stage }: StageControlProps) {
  const router = useRouter();
  const [value, setValue] = useState<ApplicationStageValue>(stage);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    setValue(stage);
  }, [stage]);

  const handleChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const next = event.target.value as ApplicationStageValue;
    setValue(next);
    setError(null);

    startTransition(async () => {
      const result = await changeStageAction(id, next);
      if (!result.ok) {
        setValue(stage);
        setError(result.error);
        toast.error(result.error);
        return;
      }

      toast.success("Stage updated.");
      router.refresh();
    });
  };

  return (
    <div className="space-y-2">
      <Label htmlFor="application-stage">Stage</Label>
      <Select
        id="application-stage"
        value={value}
        onChange={handleChange}
        disabled={pending}
        aria-describedby={error ? "application-stage-error" : undefined}
      >
        {APPLICATION_STAGES.map((option) => (
          <option key={option} value={option}>
            {humanizeEnum(option)}
          </option>
        ))}
      </Select>
      {error ? (
        <p id="application-stage-error" role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
