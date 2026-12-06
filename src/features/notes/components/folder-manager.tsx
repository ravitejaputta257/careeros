"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { FolderPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DeleteButton } from "@/components/ui/delete-button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { noteKeys } from "@/features/notes/query";
import {
  createFolderAction,
  deleteFolderAction,
  renameFolderAction,
} from "@/features/notes/notes-actions";
import type { NoteFolderList, NoteFolderView } from "@/features/notes/types";

type FolderManagerProps = {
  initialFolders: NoteFolderView[];
};

export function FolderManager({ initialFolders }: FolderManagerProps) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  const foldersQuery = useQuery({
    queryKey: noteKeys.folders,
    queryFn: async (): Promise<NoteFolderList> => {
      const response = await fetch("/api/note-folders");
      if (!response.ok) throw new Error("Unable to load folders.");
      const payload = (await response.json()) as { data: NoteFolderList };
      return payload.data;
    },
    initialData: { items: initialFolders },
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: noteKeys.folders });

  const createMutation = useMutation({
    mutationFn: async () => {
      const result = await createFolderAction({ name });
      if (!result.ok) throw new Error(result.error);
      return result.data;
    },
    onSuccess: async () => {
      setName("");
      await invalidate();
      toast.success("Folder created.");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const renameMutation = useMutation({
    mutationFn: async () => {
      if (!editingId) throw new Error("Choose a folder to rename.");
      const result = await renameFolderAction(editingId, { name: editingName });
      if (!result.ok) throw new Error(result.error);
      return result.data;
    },
    onSuccess: async () => {
      setEditingId(null);
      setEditingName("");
      await invalidate();
      toast.success("Folder renamed.");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const folders = foldersQuery.data?.items ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Folders</CardTitle>
        <CardDescription>Group notes by project or topic. Folders are private to your workspace.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <form
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
          onSubmit={(event) => {
            event.preventDefault();
            if (name.trim()) createMutation.mutate();
          }}
        >
          <FormField label="New folder" htmlFor="new-note-folder" className="flex-1">
            <Input
              id="new-note-folder"
              value={name}
              maxLength={255}
              placeholder="Interview prep"
              onChange={(event) => setName(event.target.value)}
            />
          </FormField>
          <Button type="submit" disabled={createMutation.isPending || !name.trim()}>
            <FolderPlus aria-hidden="true" className="h-4 w-4" />
            Add folder
          </Button>
        </form>

        {folders.length === 0 ? (
          <p className="text-sm text-muted-foreground">No folders yet. Notes can still be unfiled.</p>
        ) : (
          <ul className="space-y-3">
            {folders.map((folder) => (
              <li key={folder.id} className="flex flex-col gap-2 border-b border-border pb-3 last:border-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                {editingId === folder.id ? (
                  <form
                    className="flex flex-1 flex-col gap-2 sm:flex-row"
                    onSubmit={(event) => {
                      event.preventDefault();
                      if (editingName.trim()) renameMutation.mutate();
                    }}
                  >
                    <Input
                      aria-label={`Rename ${folder.name}`}
                      value={editingName}
                      maxLength={255}
                      onChange={(event) => setEditingName(event.target.value)}
                    />
                    <Button type="submit" size="sm" disabled={renameMutation.isPending || !editingName.trim()}>
                      Save
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setEditingId(null);
                        setEditingName("");
                      }}
                    >
                      Cancel
                    </Button>
                  </form>
                ) : (
                  <>
                    <div>
                      <p className="text-sm font-medium">{folder.name}</p>
                      <p className="text-xs text-muted-foreground">{folder.noteCount} active notes</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingId(folder.id);
                          setEditingName(folder.name);
                        }}
                      >
                        Rename
                      </Button>
                      <DeleteButton
                        onDelete={() => deleteFolderAction(folder.id)}
                        confirmMessage={`Delete folder “${folder.name}”? Notes in it will become unfiled.`}
                        successMessage="Folder deleted."
                        label="Delete"
                      />
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
