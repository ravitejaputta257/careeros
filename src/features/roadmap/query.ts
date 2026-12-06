import {
  roadmapListQuerySchema,
  type RoadmapListQueryValues,
} from "@/features/roadmap/schemas";

type RawQuery = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseRoadmapQuery(query: RawQuery): RoadmapListQueryValues {
  return roadmapListQuerySchema.parse({ role: first(query.role) ?? "ALL" });
}

export function roadmapQueryHref(role: RoadmapListQueryValues["role"]): string {
  return role === "ALL" ? "/roadmap" : `/roadmap?role=${encodeURIComponent(role)}`;
}
