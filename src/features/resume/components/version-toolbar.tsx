"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Copy, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DeleteButton } from "@/components/ui/delete-button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { RESUME_VERSION_STATUSES } from "@/features/resume/constants";
import {
  deleteVersionAction,
  duplicateVersionAction,
  renameVersionAction,
  setVersionStatusAction,
  syncVersionAction,
} from "@/features/resume/resume-actions";
import type { ResumeVersionDetail } from "@/features/resume/types";

export function VersionToolbar({
  resumeId,
  version,
  canEdit,
}: {
  resumeId: string;
  version: ResumeVersionDetail;
  canEdit: boolean;
}) {
  const router = useRouter();
  const [label, setLabel] = useState(version.label);
  const [status, setStatus] = useState(version.status);
  const [pending, startTransition] = useTransition();

  const run = (
    message: string,
    task: () => Promise<{ ok: boolean; error?: string }>,
    options?: { nextLabel?: string; onError?: () => void },
  ) => {
    startTransition(async () => {
      const result = await task();
      if (!result.ok) {
        options?.onError?.();
        toast.error(result.error ?? message);
        return;
      }
      toast.success(message);
      if (options?.nextLabel !== undefined) setLabel(options.nextLabel);
      router.refresh();
    });
  };

  return (
    <div className="space-y-4 rounded-lg border border-border bg-muted/30 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={version.statusVariant}>{version.statusLabel}</Badge>
        <Badge variant="outline">Version {version.versionNumber}</Badge>
        {version.isLocked ? <Badge variant="warning">Locked</Badge> : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Version label" htmlFor={`version-label-${version.id}`}>
          <Input
            id={`version-label-${version.id}`}
            value={label}
            disabled={!canEdit || pending}
            onChange={(event) => setLabel(event.target.value)}
          />
        </FormField>
        <FormField label="Status" htmlFor={`version-status-${version.id}`}>
          <Select
            id={`version-status-${version.id}`}
            value={status}
            disabled={pending}
            onChange={(event) => {
              const next = event.target.value as typeof status;
              const previous = status;
              setStatus(next);
              run("Version status updated.", () =>
                setVersionStatusAction(resumeId, version.id, { status: next }),
                { onError: () => setStatus(previous) },
              );
            }}
          >
            {RESUME_VERSION_STATUSES.map((item) => (
              <option
                key={item}
                value={item}
                disabled={version.isLocked && item !== "ARCHIVED" && item !== version.status}
              >
                {item[0]?.toUpperCase()}{item.slice(1).toLowerCase()}
              </option>
            ))}
          </Select>
        </FormField>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!canEdit || pending || label.trim() === version.label}
          onClick={() =>
            run(
              "Version renamed.",
              () => renameVersionAction(resumeId, version.id, { label: label.trim() }),
              { nextLabel: label.trim() },
            )
          }
        >
          Save label
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={() => {
            startTransition(async () => {
              const result = await duplicateVersionAction(resumeId, version.id);
              if (!result.ok) {
                toast.error(result.error);
                return;
              }
              toast.success("Version duplicated as a new draft.");
              router.push(`/resumes/${resumeId}?version=${result.data.id}`);
              router.refresh();
            });
          }}
        >
          <Copy aria-hidden="true" className="h-4 w-4" />
          Duplicate
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!canEdit || pending}
          onClick={() =>
            run("Synced profile facts without overwriting manual edits.", () =>
              syncVersionAction(resumeId, version.id),
            )
          }
        >
          <RefreshCw aria-hidden="true" className="h-4 w-4" />
          Sync from profile
        </Button>
        <DeleteButton
          onDelete={() => deleteVersionAction(resumeId, version.id)}
          confirmMessage={`Delete ${version.label}? This cannot be undone.`}
          successMessage="Version deleted."
          label="Delete version"
        />
      </div>
    </div>
  );
}
