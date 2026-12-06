import { ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DeleteButton } from "@/components/ui/delete-button";
import { BookmarkForm } from "@/features/roadmap/components/bookmark-form";
import { deleteBookmarkAction } from "@/features/roadmap/roadmap-actions";
import type { RoadmapResourceView } from "@/features/roadmap/types";

export function RoadmapResourceList({
  roadmapId,
  resources,
}: {
  roadmapId: string;
  resources: RoadmapResourceView[];
}) {
  if (resources.length === 0) {
    return (
      <p className="rounded-md border border-dashed border-border p-3 text-sm text-muted-foreground">
        No resources are listed for this task. You can still save your own bookmark.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {resources.map((resource) => (
        <li key={resource.id} className="rounded-md border border-border p-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <a
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm font-medium underline underline-offset-4 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="truncate">{resource.title}</span>
                <ExternalLink aria-hidden="true" className="h-3 w-3 shrink-0" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">{resource.typeLabel}</Badge>
                <Badge variant={resource.isBookmark ? "secondary" : "default"}>
                  {resource.isBookmark ? "Saved by you" : "Curated"}
                </Badge>
                {resource.rating ? (
                  <Badge variant="warning">{resource.rating}/5</Badge>
                ) : null}
              </div>
              {resource.description ? (
                <p className="text-xs text-muted-foreground">{resource.description}</p>
              ) : null}
            </div>
            {resource.isBookmark ? (
              <div className="flex shrink-0 flex-col items-end gap-2">
                <DeleteButton
                  onDelete={deleteBookmarkAction.bind(null, roadmapId, resource.id)}
                  confirmMessage={`Delete the bookmark "${resource.title}"?`}
                  successMessage="Bookmark deleted."
                  label="Delete"
                />
                <details className="w-full">
                  <summary className="cursor-pointer text-xs text-muted-foreground">
                    Edit bookmark
                  </summary>
                  <div className="pt-3">
                    <BookmarkForm roadmapId={roadmapId} taskId={resource.taskId} bookmark={resource} />
                  </div>
                </details>
              </div>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
