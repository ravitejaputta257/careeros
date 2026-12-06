import {
  DsaAttemptOutcome,
  Prisma,
  RevisionStatus,
  RevisionTargetType,
} from "@prisma/client";
import {
  CURATED_DSA_TOPICS,
  CURATED_DSA_TOPIC_IDS,
  isDsaSolvedStatus,
} from "@/features/dsa/constants";
import {
  dsaDifficultyLabel,
  dsaDifficultyVariant,
  dsaPlatformLabel,
  dsaRevisionStatusLabel,
  dsaRevisionStatusVariant,
  dsaStatusLabel,
  dsaStatusVariant,
  parseDsaNotes,
} from "@/features/dsa/format";
import type {
  DsaProblemCreateValues,
  DsaProblemListQueryValues,
  DsaRevisionListQueryValues,
  DsaRevisionUpdateValues,
  DsaStatusUpdateValues,
} from "@/features/dsa/schemas";
import type {
  DsaFilterOptions,
  DsaProblemDetail,
  DsaProblemListItem,
  DsaProblemListWithProgress,
  DsaRevisionList,
  DsaRevisionView,
  DsaTopicProgress,
  DsaTopicView,
} from "@/features/dsa/types";
import { addUtcDays, formatDateOnly, formatDateTime, startOfUtcDay } from "@/lib/date";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { isUuid } from "@/lib/validation";
import {
  ensurePersonalWorkspace,
  getAccessibleWorkspaces,
  type WorkspaceOwner,
} from "@/server/workspaces/workspace-service";

export type DsaOwner = WorkspaceOwner;

const problemInclude = {
  topics: { include: { topic: true } },
  attempts: {
    where: { outcome: DsaAttemptOutcome.SOLVED },
    orderBy: { occurredAt: "desc" },
    take: 1,
  },
} satisfies Prisma.DsaProblemInclude;

type DsaProblemRow = Prisma.DsaProblemGetPayload<{ include: typeof problemInclude }>;

type DsaRevisionRef = {
  id: string;
  dueAt: Date;
  status: DsaRevisionView["status"];
  intervalDays: number;
};

type DsaRevisionRow = Prisma.RevisionScheduleGetPayload<{}>;

let curatedTopicsPromise: Promise<void> | null = null;

async function seedCuratedTopics(): Promise<void> {
  for (const topic of CURATED_DSA_TOPICS) {
    await prisma.dsaTopic.upsert({
      where: { id: topic.id },
      create: {
        id: topic.id,
        key: topic.key,
        name: topic.name,
        description: topic.description,
        sortOrder: topic.sortOrder,
      },
      update: {
        key: topic.key,
        name: topic.name,
        description: topic.description,
        sortOrder: topic.sortOrder,
      },
    });
  }
}

export function ensureCuratedDsaTopics(): Promise<void> {
  if (!curatedTopicsPromise) {
    curatedTopicsPromise = seedCuratedTopics().catch((error) => {
      curatedTopicsPromise = null;
      throw error;
    });
  }
  return curatedTopicsPromise;
}

function mapTopic(topic: {
  id: string;
  key: string;
  name: string;
  description: string | null;
  sortOrder: number;
}): DsaTopicView {
  return {
    id: topic.id,
    key: topic.key,
    name: topic.name,
    description: topic.description,
    sortOrder: topic.sortOrder,
  };
}

function dateFromInput(value: string | undefined): Date | null {
  if (!value) return null;
  return new Date(`${value}T00:00:00.000Z`);
}

function notesFromInput(input: Pick<DsaProblemCreateValues, "notes" | "hint">): string {
  return JSON.stringify({
    schemaVersion: "1",
    notes: input.notes,
    hint: input.hint,
    savedAt: new Date().toISOString(),
  });
}

function intervalDaysUntil(dueAt: Date): number {
  const today = startOfUtcDay(new Date());
  const days = Math.ceil((startOfUtcDay(dueAt).getTime() - today.getTime()) / 86_400_000);
  return Math.max(1, days);
}

function revisionStatusForDate(dueAt: Date): RevisionStatus {
  return dueAt.getTime() < startOfUtcDay(new Date()).getTime()
    ? RevisionStatus.DUE
    : RevisionStatus.SCHEDULED;
}

async function validateTopicIds(topicIds: string[]): Promise<string[]> {
  const uniqueIds = [...new Set(topicIds)];
  if (uniqueIds.length === 0) return [];

  const count = await prisma.dsaTopic.count({ where: { id: { in: uniqueIds } } });
  if (count !== uniqueIds.length) {
    throw new ValidationError([
      { field: "topicIds", message: "Choose only topics from the available catalogue." },
    ]);
  }
  return uniqueIds;
}

async function syncSolvedAttempt(
  tx: Prisma.TransactionClient,
  problemId: string,
  userId: string,
  status: DsaProblemCreateValues["status"],
  solvedAt: string | undefined,
  existingSolvedAt: Date | null,
): Promise<void> {
  await tx.dsaAttempt.deleteMany({
    where: { problemId, outcome: DsaAttemptOutcome.SOLVED },
  });

  if (!isDsaSolvedStatus(status)) return;

  const occurredAt = dateFromInput(solvedAt) ?? existingSolvedAt ?? startOfUtcDay(new Date());
  await tx.dsaAttempt.create({
    data: {
      problemId,
      userId,
      outcome: DsaAttemptOutcome.SOLVED,
      occurredAt,
      notes: "Canonical solved-date record maintained by CareerOS.",
    },
  });
}

async function syncRevision(
  tx: Prisma.TransactionClient,
  input: {
    problemId: string;
    tenantId: string;
    userId: string;
    nextReviewDate: string | undefined;
  },
): Promise<void> {
  if (input.nextReviewDate === undefined) return;

  const where = {
    targetType: RevisionTargetType.DSA_PROBLEM,
    targetId: input.problemId,
  } as const;

  if (input.nextReviewDate === "") {
    await tx.revisionSchedule.deleteMany({ where });
    return;
  }

  const dueAt = dateFromInput(input.nextReviewDate);
  if (!dueAt) {
    throw new ValidationError([{ field: "nextReviewDate", message: "Enter a valid date." }]);
  }

  const existing = await tx.revisionSchedule.findFirst({
    where: {
      ...where,
      status: { in: [RevisionStatus.SCHEDULED, RevisionStatus.DUE] },
    },
    orderBy: { dueAt: "asc" },
  });

  const data = {
    dueAt,
    status: revisionStatusForDate(dueAt),
    intervalDays: intervalDaysUntil(dueAt),
    completedAt: null,
  };

  if (existing) {
    await tx.revisionSchedule.update({ where: { id: existing.id }, data });
    return;
  }

  await tx.revisionSchedule.create({
    data: {
      tenantId: input.tenantId,
      userId: input.userId,
      targetType: RevisionTargetType.DSA_PROBLEM,
      targetId: input.problemId,
      ...data,
    },
  });
}

function isDuplicateProblemError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

async function findOwnedProblem(userId: string, tenantIds: string[], id: string) {
  if (!isUuid(id)) return null;
  return prisma.dsaProblem.findFirst({
    where: { id, userId, tenantId: { in: tenantIds }, deletedAt: null },
    select: { id: true, tenantId: true },
  });
}

async function requireOwnedProblem(userId: string, tenantIds: string[], id: string) {
  const problem = await findOwnedProblem(userId, tenantIds, id);
  if (!problem) throw new NotFoundError("DSA problem not found.");
  return problem;
}

function toRevisionRef(row: DsaRevisionRow): DsaRevisionRef {
  return {
    id: row.id,
    dueAt: row.dueAt,
    status: row.status,
    intervalDays: row.intervalDays,
  };
}

function toRevisionView(
  row: DsaRevisionRow,
  title: string,
  timeZone: string,
  today = startOfUtcDay(new Date()),
): DsaRevisionView {
  return {
    id: row.id,
    problemId: row.targetId,
    title,
    dueAtIso: row.dueAt.toISOString(),
    dueLabel: formatDateOnly(row.dueAt),
    status: row.status,
    statusLabel: dsaRevisionStatusLabel(row.status),
    statusVariant: dsaRevisionStatusVariant(row.status),
    intervalDays: row.intervalDays,
    overdue: row.dueAt.getTime() < today.getTime(),
  };
}

async function revisionRefsByProblem(
  userId: string,
  tenantIds: string[],
  problemIds: string[],
): Promise<Map<string, DsaRevisionRef>> {
  const result = new Map<string, DsaRevisionRef>();
  if (problemIds.length === 0) return result;

  const rows = await prisma.revisionSchedule.findMany({
    where: {
      userId,
      tenantId: { in: tenantIds },
      targetType: RevisionTargetType.DSA_PROBLEM,
      targetId: { in: problemIds },
      status: { in: [RevisionStatus.SCHEDULED, RevisionStatus.DUE] },
    },
    orderBy: { dueAt: "asc" },
  });

  for (const row of rows) {
    if (!result.has(row.targetId)) result.set(row.targetId, toRevisionRef(row));
  }
  return result;
}

function mapProblem(
  row: DsaProblemRow,
  revisions: Map<string, DsaRevisionRef>,
  timeZone: string,
): DsaProblemListItem {
  const notes = parseDsaNotes(row.notes);
  const topics = row.topics
    .map((item) => mapTopic(item.topic))
    .sort((left, right) => left.sortOrder - right.sortOrder || left.name.localeCompare(right.name));
  const solvedAttempt = row.attempts[0] ?? null;
  const revision = revisions.get(row.id) ?? null;

  return {
    id: row.id,
    title: row.title,
    platform: row.platform,
    platformLabel: dsaPlatformLabel(row.platform),
    externalId: row.externalId,
    url: row.url,
    difficulty: row.difficulty,
    difficultyLabel: dsaDifficultyLabel(row.difficulty),
    difficultyVariant: dsaDifficultyVariant(row.difficulty),
    status: row.status,
    statusLabel: dsaStatusLabel(row.status),
    statusVariant: dsaStatusVariant(row.status),
    pattern: row.pattern,
    topics,
    notes: notes.notes,
    hint: notes.hint,
    notesSavedAt: notes.savedAt ?? null,
    solvedAtIso: solvedAttempt?.occurredAt.toISOString() ?? null,
    solvedLabel: solvedAttempt ? formatDateOnly(solvedAttempt.occurredAt) : null,
    nextReviewDateIso: revision?.dueAt.toISOString() ?? null,
    nextReviewLabel: revision ? formatDateOnly(revision.dueAt) : null,
    createdLabel: formatDateTime(row.createdAt, timeZone),
    updatedLabel: formatDateTime(row.updatedAt, timeZone),
    updatedAtIso: row.updatedAt.toISOString(),
  };
}

function buildTopicProgress(
  topics: DsaTopicView[],
  rows: Array<{
    status: DsaProblemListItem["status"];
    topics: Array<{ topic: { key: string } }>;
  }>,
): DsaTopicProgress[] {
  return topics.map((topic) => {
    const counts: DsaTopicProgress["counts"] = {
      NOT_STARTED: 0,
      ATTEMPTED: 0,
      SOLVED: 0,
      REVISIT: 0,
      MASTERED: 0,
    };

    for (const row of rows) {
      if (row.topics.some((item) => item.topic.key === topic.key)) {
        counts[row.status] += 1;
      }
    }

    const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
    const solvedCount = counts.SOLVED + counts.MASTERED;
    return {
      topicKey: topic.key,
      topicName: topic.name,
      total,
      counts,
      solvedCount,
      progressPercent: total === 0 ? 0 : Math.round((solvedCount / total) * 100),
    };
  });
}

export async function listDsaTopics(): Promise<DsaTopicView[]> {
  await ensureCuratedDsaTopics();
  const rows = await prisma.dsaTopic.findMany({
    where: { id: { in: CURATED_DSA_TOPIC_IDS } },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  return rows.map(mapTopic);
}

export async function getDsaFilterOptions(): Promise<DsaFilterOptions> {
  return { topics: await listDsaTopics() };
}

export async function listDsaProblems(
  userId: string,
  query: DsaProblemListQueryValues,
  timeZone = "UTC",
): Promise<DsaProblemListWithProgress> {
  const { tenantIds } = await getAccessibleWorkspaces(userId);
  const where: Prisma.DsaProblemWhereInput = {
    userId,
    tenantId: { in: tenantIds },
    deletedAt: null,
    ...(query.q
      ? {
          OR: [
            { title: { contains: query.q, mode: "insensitive" } },
            { externalId: { contains: query.q, mode: "insensitive" } },
            { pattern: { contains: query.q, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(query.platform !== "ALL" ? { platform: query.platform } : {}),
    ...(query.difficulty !== "ALL" ? { difficulty: query.difficulty } : {}),
    ...(query.status !== "ALL" ? { status: query.status } : {}),
    ...(query.topic !== "ALL" ? { topics: { some: { topic: { key: query.topic } } } } : {}),
  };

  if (query.due === "DUE") {
    const revisions = await prisma.revisionSchedule.findMany({
      where: {
        userId,
        tenantId: { in: tenantIds },
        targetType: RevisionTargetType.DSA_PROBLEM,
        OR: [
          { status: RevisionStatus.DUE, dueAt: { lt: addUtcDays(startOfUtcDay(new Date()), 1) } },
          { status: RevisionStatus.SCHEDULED, dueAt: { lt: addUtcDays(startOfUtcDay(new Date()), 1) } },
        ],
      },
      select: { targetId: true },
    });
    where.id = { in: [...new Set(revisions.map((revision) => revision.targetId))] };
  }

  const [total, rows] = await Promise.all([
    prisma.dsaProblem.count({ where }),
    prisma.dsaProblem.findMany({
      where,
      include: problemInclude,
      orderBy: { updatedAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
  ]);

  const revisions = await revisionRefsByProblem(
    userId,
    tenantIds,
    rows.map((row) => row.id),
  );

  const [progressRows, topics] = await Promise.all([
    prisma.dsaProblem.findMany({
      where: { userId, tenantId: { in: tenantIds }, deletedAt: null },
      select: { status: true, topics: { select: { topic: { select: { key: true } } } } },
    }),
    listDsaTopics(),
  ]);

  return {
    items: rows.map((row) => mapProblem(row, revisions, timeZone)),
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    query,
    progress: buildTopicProgress(topics, progressRows),
  };
}

export async function getDsaProblemDetail(
  userId: string,
  id: string,
  timeZone = "UTC",
): Promise<DsaProblemDetail> {
  if (!isUuid(id)) throw new NotFoundError("DSA problem not found.");
  const { tenantIds } = await getAccessibleWorkspaces(userId);
  const row = await prisma.dsaProblem.findFirst({
    where: { id, userId, tenantId: { in: tenantIds }, deletedAt: null },
    include: problemInclude,
  });
  if (!row) throw new NotFoundError("DSA problem not found.");

  const revisions = await revisionRefsByProblem(userId, tenantIds, [id]);
  return mapProblem(row, revisions, timeZone);
}

export async function createDsaProblem(
  owner: DsaOwner,
  input: DsaProblemCreateValues,
): Promise<string> {
  await ensureCuratedDsaTopics();
  const workspace = await ensurePersonalWorkspace(owner);
  const topicIds = await validateTopicIds(input.topicIds);

  try {
    return await prisma.$transaction(async (tx) => {
      const problem = await tx.dsaProblem.create({
        data: {
          tenantId: workspace.id,
          userId: owner.id,
          title: input.title,
          platform: input.platform,
          externalId: input.externalId || null,
          url: input.url || null,
          difficulty: input.difficulty,
          status: input.status,
          pattern: input.pattern || null,
          notes: notesFromInput(input),
        },
        select: { id: true },
      });

      if (topicIds.length > 0) {
        await tx.dsaProblemTopic.createMany({
          data: topicIds.map((topicId) => ({ problemId: problem.id, topicId })),
        });
      }

      await syncSolvedAttempt(tx, problem.id, owner.id, input.status, input.solvedAt, null);
      await syncRevision(tx, {
        problemId: problem.id,
        tenantId: workspace.id,
        userId: owner.id,
        nextReviewDate: input.nextReviewDate,
      });

      return problem.id;
    });
  } catch (error) {
    if (isDuplicateProblemError(error)) {
      throw new ConflictError("A problem with this platform and external ID already exists.");
    }
    throw error;
  }
}

export async function updateDsaProblem(
  userId: string,
  id: string,
  input: DsaProblemCreateValues,
  timeZone = "UTC",
): Promise<DsaProblemDetail> {
  const { tenantIds } = await getAccessibleWorkspaces(userId);
  const owned = await requireOwnedProblem(userId, tenantIds, id);
  await ensureCuratedDsaTopics();
  const topicIds = await validateTopicIds(input.topicIds);

  try {
    await prisma.$transaction(async (tx) => {
      await tx.dsaProblem.update({
        where: { id },
        data: {
          title: input.title,
          platform: input.platform,
          externalId: input.externalId || null,
          url: input.url || null,
          difficulty: input.difficulty,
          status: input.status,
          pattern: input.pattern || null,
          notes: notesFromInput(input),
        },
      });

      await tx.dsaProblemTopic.deleteMany({ where: { problemId: id } });
      if (topicIds.length > 0) {
        await tx.dsaProblemTopic.createMany({
          data: topicIds.map((topicId) => ({ problemId: id, topicId })),
        });
      }

      const existingSolved = await tx.dsaAttempt.findFirst({
        where: { problemId: id, outcome: DsaAttemptOutcome.SOLVED },
        orderBy: { occurredAt: "asc" },
        select: { occurredAt: true },
      });

      await syncSolvedAttempt(
        tx,
        id,
        userId,
        input.status,
        input.solvedAt,
        existingSolved?.occurredAt ?? null,
      );
      await syncRevision(tx, {
        problemId: id,
        tenantId: owned.tenantId,
        userId,
        nextReviewDate: input.nextReviewDate,
      });
    });
  } catch (error) {
    if (isDuplicateProblemError(error)) {
      throw new ConflictError("A problem with this platform and external ID already exists.");
    }
    throw error;
  }

  return getDsaProblemDetail(userId, id, timeZone);
}

export async function deleteDsaProblem(userId: string, id: string): Promise<void> {
  const { tenantIds } = await getAccessibleWorkspaces(userId);
  await requireOwnedProblem(userId, tenantIds, id);

  await prisma.$transaction(async (tx) => {
    await tx.dsaProblem.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await tx.revisionSchedule.deleteMany({
      where: {
        targetType: RevisionTargetType.DSA_PROBLEM,
        targetId: id,
        userId,
        tenantId: { in: tenantIds },
      },
    });
  });
}

export async function setDsaProblemStatus(
  userId: string,
  id: string,
  input: DsaStatusUpdateValues,
  timeZone = "UTC",
): Promise<DsaProblemDetail> {
  const { tenantIds } = await getAccessibleWorkspaces(userId);
  await requireOwnedProblem(userId, tenantIds, id);

  await prisma.$transaction(async (tx) => {
    const existingSolved = await tx.dsaAttempt.findFirst({
      where: { problemId: id, outcome: DsaAttemptOutcome.SOLVED },
      orderBy: { occurredAt: "asc" },
      select: { occurredAt: true },
    });

    await tx.dsaProblem.update({ where: { id }, data: { status: input.status } });
    await syncSolvedAttempt(
      tx,
      id,
      userId,
      input.status,
      input.solvedAt,
      existingSolved?.occurredAt ?? null,
    );
  });

  return getDsaProblemDetail(userId, id, timeZone);
}

export async function listDsaRevisions(
  userId: string,
  query: DsaRevisionListQueryValues,
  timeZone = "UTC",
): Promise<DsaRevisionList> {
  const { tenantIds } = await getAccessibleWorkspaces(userId);
  const where: Prisma.RevisionScheduleWhereInput = {
    userId,
    tenantId: { in: tenantIds },
    targetType: RevisionTargetType.DSA_PROBLEM,
  };

  if (query.view === "DUE") {
    where.OR = [
      { status: RevisionStatus.DUE, dueAt: { lt: addUtcDays(startOfUtcDay(new Date()), 1) } },
      { status: RevisionStatus.SCHEDULED, dueAt: { lt: addUtcDays(startOfUtcDay(new Date()), 1) } },
    ];
  } else if (query.view !== "ALL") {
    where.status = query.view;
  }

  const [total, rows] = await Promise.all([
    prisma.revisionSchedule.count({ where }),
    prisma.revisionSchedule.findMany({
      where,
      orderBy: { dueAt: "asc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
  ]);

  const problems = await prisma.dsaProblem.findMany({
    where: {
      id: { in: rows.map((row) => row.targetId) },
      userId,
      tenantId: { in: tenantIds },
      deletedAt: null,
    },
    select: { id: true, title: true },
  });
  const titles = new Map(problems.map((problem) => [problem.id, problem.title]));
  const today = startOfUtcDay(new Date());

  return {
    items: rows
      .filter((row) => titles.has(row.targetId))
      .map((row) => toRevisionView(row, titles.get(row.targetId) ?? "DSA problem", timeZone, today)),
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    query,
  };
}

async function getDsaRevision(
  userId: string,
  id: string,
  tenantIds: string[],
  timeZone: string,
): Promise<DsaRevisionView> {
  if (!isUuid(id)) throw new NotFoundError("DSA revision not found.");
  const revision = await prisma.revisionSchedule.findFirst({
    where: {
      id,
      userId,
      tenantId: { in: tenantIds },
      targetType: RevisionTargetType.DSA_PROBLEM,
    },
  });
  if (!revision) throw new NotFoundError("DSA revision not found.");

  const problem = await prisma.dsaProblem.findFirst({
    where: {
      id: revision.targetId,
      userId,
      tenantId: { in: tenantIds },
      deletedAt: null,
    },
    select: { title: true },
  });
  if (!problem) throw new NotFoundError("DSA revision not found.");

  return toRevisionView(revision, problem.title, timeZone);
}

export async function setDsaRevisionStatus(
  userId: string,
  id: string,
  input: DsaRevisionUpdateValues,
  timeZone = "UTC",
): Promise<DsaRevisionView> {
  const { tenantIds } = await getAccessibleWorkspaces(userId);
  const revision = await prisma.revisionSchedule.findFirst({
    where: {
      id,
      userId,
      tenantId: { in: tenantIds },
      targetType: RevisionTargetType.DSA_PROBLEM,
    },
  });
  if (!revision) throw new NotFoundError("DSA revision not found.");

  const problem = await prisma.dsaProblem.findFirst({
    where: {
      id: revision.targetId,
      userId,
      tenantId: { in: tenantIds },
      deletedAt: null,
    },
    select: { id: true },
  });
  if (!problem) throw new NotFoundError("DSA revision not found.");

  if (input.status) {
    await prisma.revisionSchedule.update({
      where: { id },
      data: {
        status: input.status,
        completedAt: input.status === RevisionStatus.COMPLETED ? new Date() : null,
      },
    });
  } else if (input.dueAt) {
    const dueAt = dateFromInput(input.dueAt);
    if (!dueAt) {
      throw new ValidationError([{ field: "dueAt", message: "Enter a valid date." }]);
    }
    await prisma.revisionSchedule.update({
      where: { id },
      data: {
        dueAt,
        status: revisionStatusForDate(dueAt),
        intervalDays: intervalDaysUntil(dueAt),
        completedAt: null,
      },
    });
  }

  return getDsaRevision(userId, id, tenantIds, timeZone);
}
