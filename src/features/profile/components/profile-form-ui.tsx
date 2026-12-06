"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DeleteButton } from "@/components/ui/delete-button";
import type { ActionResult } from "@/types/action";

export function SectionCard({
  title,
  description,
  count,
  addLabel,
  onAdd,
  children,
}: {
  title: string;
  description: string;
  count: number;
  addLabel: string;
  onAdd: () => void;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div className="space-y-1.5">
          <CardTitle>
            {title} <span className="text-sm font-normal text-muted-foreground">({count})</span>
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={onAdd}>
          {addLabel}
        </Button>
      </CardHeader>
      <CardContent className="space-y-5">{children}</CardContent>
    </Card>
  );
}

export function ItemActions({
  onEdit,
  onDelete,
  confirmMessage,
  successMessage,
  deleteLabel = "Remove",
}: {
  onEdit: () => void;
  onDelete: () => Promise<ActionResult>;
  confirmMessage: string;
  successMessage: string;
  deleteLabel?: string;
}) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <Button type="button" variant="ghost" size="sm" onClick={onEdit}>
        Edit
      </Button>
      <DeleteButton
        onDelete={onDelete}
        confirmMessage={confirmMessage}
        successMessage={successMessage}
        label={deleteLabel}
      />
    </div>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
    >
      {message}
    </div>
  );
}

export function FormActions({
  saveLabel,
  pending,
  onCancel,
}: {
  saveLabel: string;
  pending: boolean;
  onCancel: () => void;
}) {
  return (
    <div className="flex gap-2">
      <Button type="submit" disabled={pending}>
        {pending ? "Saving..." : saveLabel}
      </Button>
      <Button type="button" variant="ghost" onClick={onCancel}>
        Cancel
      </Button>
    </div>
  );
}
