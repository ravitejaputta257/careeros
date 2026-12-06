"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Link2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  NOTE_TARGET_TYPES,
  NOTE_TARGET_TYPE_LABELS,
  type NoteTargetTypeValue,
} from "@/features/notes/constants";
import { noteKeys } from "@/features/notes/query";
import {
  createNoteLinkAction,
  deleteNoteLinkAction,
} from "@/features/notes/notes-actions";
import type { LinkTargetList, NoteLinkView } from "@/features/notes/types";

type LinkManagerProps = {
  noteId: string;
  initialLinks: NoteLinkView[];
};

export function LinkManager({ noteId, initialLinks }: LinkManagerProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [targetType, setTargetType] = useState<NoteTargetTypeValue>("APPLICATION");
  const [targetId, setTargetId] = useState("");
  const [label, setLabel] = useState("");
  const [links, setLinks] = useState(initialLinks);

  const targetsQuery = useQuery({
    queryKey: noteKeys.linkTargets(targetType),
    queryFn: async (): Promise<LinkTargetList> => {
      const response = await fetch(`/api/notes/link-targets?type=${encodeURIComponent(targetType)}`);
      if (!response.ok) throw new Error("Unable to load linked records.");
      const payload = (await response.json()) as { data: LinkTargetList };
      return payload.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const result = await createNoteLinkAction(noteId, {
        targetType,
        targetId,
        label: label.trim() || undefined,
      });
      if (!result.ok) throw new Error(result.error);
      return result.data;
    },
    onSuccess: (link) => {
      setLinks((current) => [...current, link]);
      setTargetId("");
      setLabel("");
      toast.success("Record linked.");
      router.refresh();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (linkId: string) => {
      const result = await deleteNoteLinkAction(noteId, linkId);
      if (!result.ok) throw new Error(result.error);
      return linkId;
    },
    onSuccess: (linkId) => {
      setLinks((current) => current.filter((link) => link.id !== linkId));
      toast.success("Link removed.");
      router.refresh();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const targets = targetsQuery.data?.items ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Linked records</CardTitle>
        <CardDescription>
          Attach this note to an application, resume version, roadmap task, DSA problem, or interview session you can access.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <form
          className="grid gap-3 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (targetId) createMutation.mutate();
          }}
        >
          <FormField label="Record type" htmlFor="note-link-type">
            <Select
              id="note-link-type"
              value={targetType}
              onChange={(event) => {
                setTargetType(event.target.value as NoteTargetTypeValue);
                setTargetId("");
              }}
            >
              {NOTE_TARGET_TYPES.map((type) => (
                <option key={type} value={type}>
                  {NOTE_TARGET_TYPE_LABELS[type]}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Record" htmlFor="note-link-target">
            <Select
              id="note-link-target"
              value={targetId}
              disabled={targetsQuery.isLoading}
              onChange={(event) => setTargetId(event.target.value)}
            >
              <option value="">Choose a record</option>
              {targets.map((target) => (
                <option key={target.id} value={target.id}>
                  {target.label}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Custom label" htmlFor="note-link-label" className="sm:col-span-2" hint="Optional.">
            <Input
              id="note-link-label"
              value={label}
              maxLength={255}
              placeholder="Why this record matters"
              onChange={(event) => setLabel(event.target.value)}
            />
          </FormField>

          <div className="sm:col-span-2">
            <Button type="submit" disabled={createMutation.isPending || !targetId}>
              <Link2 aria-hidden="true" className="h-4 w-4" />
              Add link
            </Button>
          </div>
        </form>

        {targetsQuery.isError ? (
          <p role="alert" className="text-sm text-destructive">Unable to load linked records.</p>
        ) : null}

        {links.length === 0 ? (
          <p className="text-sm text-muted-foreground">No linked records yet.</p>
        ) : (
          <ul className="space-y-3">
            {links.map((link) => (
              <li key={link.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3">
                <div className="min-w-0">
                  <a href={link.href} className="text-sm font-medium text-primary hover:underline">
                    {link.label ?? link.targetLabel}
                  </a>
                  <p className="text-xs text-muted-foreground">
                    {link.targetTypeLabel} · added {link.createdLabel}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={`Remove link to ${link.targetLabel}`}
                  disabled={deleteMutation.isPending}
                  onClick={() => deleteMutation.mutate(link.id)}
                >
                  <Trash2 aria-hidden="true" className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
