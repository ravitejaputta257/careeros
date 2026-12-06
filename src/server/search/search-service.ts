import { Prisma } from "@prisma/client";
import {
  SEARCH_FETCH_LIMIT,
  SEARCH_TYPE_LABELS,
  SEARCH_TYPES,
  type SearchTypeValue,
} from "@/features/search/constants";
import { containsText, makeExcerpt } from "@/features/search/highlight";
import type {
  GlobalSearchQuery,
  GlobalSearchResult,
  GlobalSearchResultList,
} from "@/features/search/types";
import { formatDateTime } from "@/lib/date";
import { humanizeEnum } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getAccessibleWorkspaces } from "@/server/workspaces/workspace-service";

type RawResult = {
  id: string;
  type: SearchTypeValue;
  title: string;
  subtitle: string;
  snippet: string | null;
  href: string;
  updatedAt: Date;
  relevanceTexts: Array<string | null | undefined>;
};

type ScoredResult = GlobalSearchResult & {
  score: number;
  timestamp: number;
};

function insensitive(value: string): { contains: string; mode: "insensitive" } {
  return { contains: value, mode: "insensitive" };
}

function relevanceScore(texts: Array<string | null | undefined>, query: string): number {
  const needle = query.trim().toLocaleLowerCase();
  let score = 0;

  for (const [index, text] of texts.entries()) {
    const value = text?.toLocaleLowerCase();
    if (!value) continue;

    const primary = index === 0;
    if (value === needle) score = Math.max(score, primary ? 6 : 3);
    else if (value.startsWith(needle)) score = Math.max(score, primary ? 5 : 2);
    else if (value.includes(needle)) score = Math.max(score, primary ? 4 : 1);
  }

  return score || 1;
}

function toScoredResult(raw: RawResult, query: string, timezone: string): ScoredResult {
  return {
    id: raw.id,
    type: raw.type,
    typeLabel: SEARCH_TYPE_LABELS[raw.type],
    title: raw.title,
    subtitle: raw.subtitle,
    snippet: raw.snippet,
    href: raw.href,
    updatedAt: raw.updatedAt.toISOString(),
    updatedLabel: formatDateTime(raw.updatedAt, timezone),
    score: relevanceScore(raw.relevanceTexts, query),
    timestamp: raw.updatedAt.getTime(),
  };
}

export function emptyGlobalSearchResult(query: GlobalSearchQuery): GlobalSearchResultList {
  return {
    items: [],
    total: 0,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: 1,
    query,
    groups: SEARCH_TYPES.map((type) => ({
      type,
      label: SEARCH_TYPE_LABELS[type],
      count: 0,
    })),
  };
}

export async function globalSearch(
  userId: string,
  query: GlobalSearchQuery,
  timezone: string,
): Promise<GlobalSearchResultList> {
  const { tenantIds } = await getAccessibleWorkspaces(userId);
  if (tenantIds.length === 0) return emptyGlobalSearchResult(query);

  const include = (type: SearchTypeValue) => query.type === "ALL" || query.type === type;
  const q = query.q;

  const applicationWhere: Prisma.ApplicationWhereInput = {
    userId,
    tenantId: { in: tenantIds },
    deletedAt: null,
    OR: [
      { title: insensitive(q) },
      { location: insensitive(q) },
      { description: insensitive(q) },
      { company: { name: insensitive(q) } },
    ],
  };

  const resumeWhere: Prisma.ResumeWhereInput = {
    userId,
    tenantId: { in: tenantIds },
    deletedAt: null,
    name: insensitive(q),
  };

  const resumeVersionWhere: Prisma.ResumeVersionWhereInput = {
    label: insensitive(q),
    resume: {
      userId,
      tenantId: { in: tenantIds },
      deletedAt: null,
    },
  };

  const noteWhere: Prisma.NoteWhereInput = {
    userId,
    tenantId: { in: tenantIds },
    deletedAt: null,
    OR: [{ title: insensitive(q) }, { content: insensitive(q) }],
  };

  const dsaWhere: Prisma.DsaProblemWhereInput = {
    userId,
    tenantId: { in: tenantIds },
    deletedAt: null,
    OR: [
      { title: insensitive(q) },
      { externalId: insensitive(q) },
      { pattern: insensitive(q) },
      { notes: insensitive(q) },
    ],
  };

  const userRoadmaps = await prisma.userRoadmap.findMany({
    where: { userId, tenantId: { in: tenantIds } },
    select: {
      id: true,
      roadmapId: true,
      status: true,
      updatedAt: true,
      roadmap: { select: { roleName: true, description: true } },
    },
  });

  const roadmapIds = userRoadmaps.map((item) => item.roadmapId);
  const userRoadmapByRoadmapId = new Map(userRoadmaps.map((item) => [item.roadmapId, item.id]));
  const roadmapCount = userRoadmaps.filter(
    (item) =>
      containsText(item.roadmap.roleName, q) || containsText(item.roadmap.description, q),
  ).length;

  const milestoneWhere: Prisma.RoadmapMilestoneWhereInput = {
    roadmapId: { in: roadmapIds },
    OR: [{ title: insensitive(q) }, { description: insensitive(q) }],
  };

  const taskWhere: Prisma.RoadmapTaskWhereInput = {
    milestone: { roadmapId: { in: roadmapIds } },
    OR: [{ title: insensitive(q) }, { description: insensitive(q) }],
  };

  const [
    applicationCount,
    resumeNameCount,
    resumeVersionCount,
    noteCount,
    milestoneCount,
    taskCount,
    dsaCount,
  ] = await Promise.all([
    prisma.application.count({ where: applicationWhere }),
    prisma.resume.count({ where: resumeWhere }),
    prisma.resumeVersion.count({ where: resumeVersionWhere }),
    prisma.note.count({ where: noteWhere }),
    prisma.roadmapMilestone.count({ where: milestoneWhere }),
    prisma.roadmapTask.count({ where: taskWhere }),
    prisma.dsaProblem.count({ where: dsaWhere }),
  ]);

  const [applicationRows, resumeNameRows, resumeVersionRows, noteRows, dsaRows] =
    await Promise.all([
      include("APPLICATION")
        ? prisma.application.findMany({
            where: applicationWhere,
            take: SEARCH_FETCH_LIMIT,
            orderBy: { updatedAt: "desc" },
            select: {
              id: true,
              title: true,
              location: true,
              description: true,
              updatedAt: true,
              company: { select: { name: true } },
            },
          })
        : Promise.resolve([]),
      include("RESUME")
        ? prisma.resume.findMany({
            where: resumeWhere,
            take: SEARCH_FETCH_LIMIT,
            orderBy: { updatedAt: "desc" },
            select: {
              id: true,
              name: true,
              updatedAt: true,
              _count: { select: { versions: true } },
            },
          })
        : Promise.resolve([]),
      include("RESUME")
        ? prisma.resumeVersion.findMany({
            where: resumeVersionWhere,
            take: SEARCH_FETCH_LIMIT,
            orderBy: { updatedAt: "desc" },
            select: {
              id: true,
              versionNumber: true,
              label: true,
              status: true,
              updatedAt: true,
              resume: { select: { id: true, name: true } },
            },
          })
        : Promise.resolve([]),
      include("NOTE")
        ? prisma.note.findMany({
            where: noteWhere,
            take: SEARCH_FETCH_LIMIT,
            orderBy: { updatedAt: "desc" },
            select: {
              id: true,
              title: true,
              content: true,
              archived: true,
              updatedAt: true,
              folder: { select: { name: true } },
            },
          })
        : Promise.resolve([]),
      include("DSA_PROBLEM")
        ? prisma.dsaProblem.findMany({
            where: dsaWhere,
            take: SEARCH_FETCH_LIMIT,
            orderBy: { updatedAt: "desc" },
            select: {
              id: true,
              title: true,
              externalId: true,
              pattern: true,
              notes: true,
              difficulty: true,
              status: true,
              updatedAt: true,
            },
          })
        : Promise.resolve([]),
    ]);

  const scored: ScoredResult[] = [];

  for (const row of applicationRows) {
    scored.push(
      toScoredResult(
        {
          id: `application:${row.id}`,
          type: "APPLICATION",
          title: row.title,
          subtitle: `${row.company.name}${row.location ? ` · ${row.location}` : ""}`,
          snippet: makeExcerpt(row.description, q),
          href: `/applications/${row.id}`,
          updatedAt: row.updatedAt,
          relevanceTexts: [row.title, row.company.name, row.location, row.description],
        },
        q,
        timezone,
      ),
    );
  }

  for (const row of resumeNameRows) {
    const versionLabel = row._count.versions === 1 ? "1 version" : `${row._count.versions} versions`;
    scored.push(
      toScoredResult(
        {
          id: `resume:${row.id}`,
          type: "RESUME",
          title: row.name,
          subtitle: `Resume · ${versionLabel}`,
          snippet: null,
          href: `/resumes/${row.id}`,
          updatedAt: row.updatedAt,
          relevanceTexts: [row.name],
        },
        q,
        timezone,
      ),
    );
  }

  for (const row of resumeVersionRows) {
    scored.push(
      toScoredResult(
        {
          id: `resume-version:${row.id}`,
          type: "RESUME",
          title: row.label?.trim() || `Version ${row.versionNumber}`,
          subtitle: `Resume version · ${row.resume.name} · ${humanizeEnum(row.status)}`,
          snippet: null,
          href: `/resumes/${row.resume.id}`,
          updatedAt: row.updatedAt,
          relevanceTexts: [row.label?.trim() || `Version ${row.versionNumber}`, row.resume.name],
        },
        q,
        timezone,
      ),
    );
  }

  for (const row of noteRows) {
    scored.push(
      toScoredResult(
        {
          id: `note:${row.id}`,
          type: "NOTE",
          title: row.title,
          subtitle: `Note${row.folder ? ` · ${row.folder.name}` : ""}${
            row.archived ? " · Archived" : ""
          }`,
          snippet: makeExcerpt(row.content, q),
          href: `/notes/${row.id}`,
          updatedAt: row.updatedAt,
          relevanceTexts: [row.title, row.content],
        },
        q,
        timezone,
      ),
    );
  }

  for (const row of dsaRows) {
    scored.push(
      toScoredResult(
        {
          id: `dsa-problem:${row.id}`,
          type: "DSA_PROBLEM",
          title: row.title,
          subtitle: `DSA · ${humanizeEnum(row.difficulty)} · ${humanizeEnum(row.status)}`,
          snippet: makeExcerpt(row.notes, q) ?? (row.pattern ? `Pattern: ${row.pattern}` : null),
          href: `/dsa/${row.id}`,
          updatedAt: row.updatedAt,
          relevanceTexts: [row.title, row.externalId, row.pattern, row.notes],
        },
        q,
        timezone,
      ),
    );
  }

  if (include("ROADMAP") && roadmapIds.length > 0) {
    for (const item of userRoadmaps) {
      if (
        !containsText(item.roadmap.roleName, q) &&
        !containsText(item.roadmap.description, q)
      ) {
        continue;
      }

      scored.push(
        toScoredResult(
          {
            id: `user-roadmap:${item.id}`,
            type: "ROADMAP",
            title: `${item.roadmap.roleName} roadmap`,
            subtitle: `Roadmap · ${humanizeEnum(item.status)}`,
            snippet: makeExcerpt(item.roadmap.description, q),
            href: `/roadmap/${item.id}`,
            updatedAt: item.updatedAt,
            relevanceTexts: [item.roadmap.roleName, item.roadmap.description],
          },
          q,
          timezone,
        ),
      );
    }

    const [milestoneRows, allMilestones, taskRows] = await Promise.all([
      prisma.roadmapMilestone.findMany({
        where: milestoneWhere,
        take: SEARCH_FETCH_LIMIT,
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          roadmapId: true,
          title: true,
          description: true,
          updatedAt: true,
          roadmap: { select: { roleName: true } },
        },
      }),
      prisma.roadmapMilestone.findMany({
        where: { roadmapId: { in: roadmapIds } },
        take: SEARCH_FETCH_LIMIT,
        select: { id: true, roadmapId: true, title: true },
      }),
      prisma.roadmapTask.findMany({
        where: taskWhere,
        take: SEARCH_FETCH_LIMIT,
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          milestoneId: true,
          title: true,
          description: true,
          type: true,
          updatedAt: true,
          milestone: { select: { title: true, roadmap: { select: { roleName: true } } } },
        },
      }),
    ]);

    const milestoneMap = new Map(
      allMilestones.map((item) => [item.id, { roadmapId: item.roadmapId, title: item.title }]),
    );

    for (const row of milestoneRows) {
      const userRoadmapId = userRoadmapByRoadmapId.get(row.roadmapId);
      if (!userRoadmapId) continue;

      scored.push(
        toScoredResult(
          {
            id: `roadmap-milestone:${row.id}`,
            type: "ROADMAP",
            title: row.title,
            subtitle: `Roadmap milestone · ${row.roadmap.roleName}`,
            snippet: makeExcerpt(row.description, q),
            href: `/roadmap/${userRoadmapId}`,
            updatedAt: row.updatedAt,
            relevanceTexts: [row.title, row.description, row.roadmap.roleName],
          },
          q,
          timezone,
        ),
      );
    }

    for (const row of taskRows) {
      const milestone = milestoneMap.get(row.milestoneId);
      const userRoadmapId = milestone
        ? userRoadmapByRoadmapId.get(milestone.roadmapId)
        : undefined;
      if (!userRoadmapId || !milestone) continue;

      scored.push(
        toScoredResult(
          {
            id: `roadmap-task:${row.id}`,
            type: "ROADMAP",
            title: row.title,
            subtitle: `${humanizeEnum(row.type)} task · ${milestone.title}`,
            snippet: makeExcerpt(row.description, q),
            href: `/roadmap/${userRoadmapId}`,
            updatedAt: row.updatedAt,
            relevanceTexts: [row.title, row.description, milestone.title],
          },
          q,
          timezone,
        ),
      );
    }
  }

  const countsByType: Record<SearchTypeValue, number> = {
    APPLICATION: applicationCount,
    RESUME: resumeNameCount + resumeVersionCount,
    NOTE: noteCount,
    ROADMAP: roadmapCount + milestoneCount + taskCount,
    DSA_PROBLEM: dsaCount,
  };

  const total =
    query.type === "ALL"
      ? SEARCH_TYPES.reduce((sum, type) => sum + countsByType[type], 0)
      : countsByType[query.type];

  scored.sort(
    (a, b) => b.score - a.score || b.timestamp - a.timestamp || a.id.localeCompare(b.id),
  );

  const start = (query.page - 1) * query.pageSize;
  const items = scored
    .slice(start, start + query.pageSize)
    .map(({ score: _score, timestamp: _timestamp, ...item }) => item);

  return {
    items,
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    query,
    groups: SEARCH_TYPES.map((type) => ({
      type,
      label: SEARCH_TYPE_LABELS[type],
      count: countsByType[type],
    })),
  };
}
