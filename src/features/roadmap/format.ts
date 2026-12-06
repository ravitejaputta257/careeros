import {
  RESOURCE_TYPE_LABELS,
  ROADMAP_ROLE_LABELS,
  ROADMAP_STATUS_LABELS,
  ROADMAP_STATUS_VARIANTS,
  ROADMAP_TASK_TYPE_LABELS,
  TASK_STATUS_LABELS,
  TASK_STATUS_VARIANTS,
  type ResourceTypeValue,
  type RoadmapRoleKey,
  type RoadmapStatusValue,
  type RoadmapTaskTypeValue,
  type TaskStatusValue,
} from "@/features/roadmap/constants";
import { humanizeEnum } from "@/lib/format";
import type { RoadmapBadgeVariant } from "@/features/roadmap/types";

export function roadmapRoleLabel(roleKey: string): string {
  return roleKey in ROADMAP_ROLE_LABELS
    ? ROADMAP_ROLE_LABELS[roleKey as RoadmapRoleKey]
    : humanizeEnum(roleKey);
}

export function roadmapStatusLabel(status: string): string {
  return status in ROADMAP_STATUS_LABELS
    ? ROADMAP_STATUS_LABELS[status as RoadmapStatusValue]
    : humanizeEnum(status);
}

export function roadmapStatusVariant(status: string): RoadmapBadgeVariant {
  return status in ROADMAP_STATUS_VARIANTS
    ? ROADMAP_STATUS_VARIANTS[status as RoadmapStatusValue]
    : "outline";
}

export function taskStatusLabel(status: string): string {
  return status in TASK_STATUS_LABELS
    ? TASK_STATUS_LABELS[status as TaskStatusValue]
    : humanizeEnum(status);
}

export function taskStatusVariant(status: string): RoadmapBadgeVariant {
  return status in TASK_STATUS_VARIANTS
    ? TASK_STATUS_VARIANTS[status as TaskStatusValue]
    : "outline";
}

export function resourceTypeLabel(type: string): string {
  return type in RESOURCE_TYPE_LABELS
    ? RESOURCE_TYPE_LABELS[type as ResourceTypeValue]
    : humanizeEnum(type);
}

export function roadmapTaskTypeLabel(type: string): string {
  return type in ROADMAP_TASK_TYPE_LABELS
    ? ROADMAP_TASK_TYPE_LABELS[type as RoadmapTaskTypeValue]
    : humanizeEnum(type);
}

export function progressPercent(completed: number, total: number): number {
  if (total === 0) return 0;
  return Math.min(100, Math.max(0, Math.round((completed / total) * 100)));
}
