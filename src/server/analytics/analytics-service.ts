import {
  ApplicationOutcome,
  ApplicationStage,
  Prisma,
  TaskStatus,
  UserRoadmapStatus,
} from "@prisma/client";
import {
  ANALYTICS_NOTICE,
  ANALYTICS_RESPONSE_EXPLANATION,
  ANALYTICS_RESPONSE_FORMULA,
  APPLICATION_SOURCE_ORDER,
  APPLICATION_STAGE_ORDER,
} from "@/features/analytics/constants";
import { formatAnalyticsRange, formatMonthKey } from "@/features/analytics/format";
import type {
  AnalyticsBucket,
  AnalyticsPoint,
  AnalyticsQueryValues,
  AnalyticsResponseCounts,
  AnalyticsResponseSummary,
  AnalyticsRoadmapItem,
  AnalyticsSkillItem,
  AnalyticsSnapshot,
  AnalyticsWindow,
} from "@/features/analytics/types";
import { ForbiddenError } from "@/lib/errors";
import { humanizeEnum } from "@/lib/format";
import { addUtcDays, dateKey, formatDateOnly, startOfUtcDay } from "@/lib/date";
import { prisma } from "@/lib/prisma";
import { getDashboardActions } from "@/server/dashboard/dashboard-service";
import { getAccessibleWorkspaces } from "@/server/workspaces/workspace-service";

const DAY_MS = 86_400_000;
const WEEKS_IN_NINETY_DAYS = 13;

const RESPONSE_STAGES: ApplicationStage[] = [
  ApplicationStage.SCREENING,
  ApplicationStage.ASSESSMENT,
  ApplicationStage.INTERVIEW,
  ApplicationStage.OFFER,
  ApplicationStage.REJECTED,
];

const RESPONSE_OUTCOMES: ApplicationOutcome[] = [
  ApplicationOutcome.OFFER,
  ApplicationOutcome.REJECTED,
  ApplicationOutcome.ACCEPTED,
];

const EXCLUDED_STAGES: ApplicationStage[] = [
  ApplicationStage.SAVED,
  ApplicationStage.WITHDRAWN,
  ApplicationStage.CLOSED,
];

type AnalyticsApplication = {
  id: string;
  stage: ApplicationStage;
  outcome: ApplicationOutcome;
  source: string;
  appliedAt: Date | null;
  createdAt: Date;
};

function toPercent(part: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((part / total) * 1000) / 10;
}

function startOfUtcMonth(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

function monthKey(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function resolveWindow(range: AnalyticsQueryValues["range"], today: Date): AnalyticsWindow {
  if (range === "all") {
    return {
      range,
      label: formatAnalyticsRange(range),
      bucket: "month",
      start: null,
      end: today.toISOString(),
    };
  }

  const days = range === "30d" ? 30 : 90;
  const start = addUtcDays(today, -(days - 1));
  return {
    range,
    label: formatAnalyticsRange(range),
    bucket: range === "30d" ? "day" : "week",
    start: start.toISOString(),
    end: today.toISOString(),
  };
}

function isEligible(application: AnalyticsApplication): boolean {
  return (
    !EXCLUDED_STAGES.includes(application.stage) &&
    application.outcome !== ApplicationOutcome.WITHDRAWN
  );
}

function isResponded(application: AnalyticsApplication): boolean {
  return (
    RESPONSE_STAGES.includes(application.stage) ||
    RESPONSE_OUTCOMES.includes(application.outcome)
  );
}

function isRejected(application: AnalyticsApplication): boolean {
  return (
    application.stage === ApplicationStage.REJECTED ||
    application.outcome === ApplicationOutcome.REJECTED
  );
}

function summarizeResponse(applications: AnalyticsApplication[]): AnalyticsResponseCounts {
  const eligible = applications.filter(isEligible);
  const responded = eligible.filter(isResponded).length;
  return {
    eligible: eligible.length,
    responded,
    noResponse: eligible.filter((application) => !isResponded(application)).length,
    rejected: eligible.filter(isRejected).length,
    rate: toPercent(responded, eligible.length),
  };
}

function buildApplicationsOverTime(
  applications: AnalyticsApplication[],
  window: AnalyticsWindow,
  today: Date,
): AnalyticsPoint[] {
  if (window.range === "30d") {
    const start = window.start ? new Date(window.start) : today;
    const counts = new Map<string, number>();
    for (const application of applications) {
      const key = dateKey(application.appliedAt ?? application.createdAt);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }

    return Array.from({ length: 30 }, (_, index) => {
      const day = addUtcDays(start, index);
      const key = dateKey(day);
      return { date: key, label: formatDateOnly(day), count: counts.get(key) ?? 0 };
    });
  }

  if (window.range === "90d") {
    const start = window.start ? new Date(window.start) : today;
    const counts = new Map<number, number>();
    for (const application of applications) {
      const bucketDate = startOfUtcDay(application.appliedAt ?? application.createdAt);
      const index = Math.floor((bucketDate.getTime() - start.getTime()) / (DAY_MS * 7));
      if (index >= 0 && index < WEEKS_IN_NINETY_DAYS) {
        counts.set(index, (counts.get(index) ?? 0) + 1);
      }
    }

    return Array.from({ length: WEEKS_IN_NINETY_DAYS }, (_, index) => {
      const weekStart = addUtcDays(start, index * 7);
      const rawWeekEnd = addUtcDays(weekStart, 6);
      const weekEnd = rawWeekEnd > today ? today : rawWeekEnd;
      return {
        date: dateKey(weekStart),
        label: `${formatDateOnly(weekStart)} – ${formatDateOnly(weekEnd)}`,
        count: counts.get(index) ?? 0,
      };
    });
  }

  const counts = new Map<string, number>();
  let earliest = today;
  for (const application of applications) {
    const date = application.appliedAt ?? application.createdAt;
    if (date < earliest) earliest = date;
    const key = monthKey(date);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const firstMonth = applications.length > 0 ? startOfUtcMonth(earliest) : startOfUtcMonth(today);
  const lastMonth = startOfUtcMonth(today);
  const points: AnalyticsPoint[] = [];
  const cursor = new Date(firstMonth);

  while (cursor <= lastMonth) {
    const key = monthKey(cursor);
    points.push({ date: key, label: formatMonthKey(key), count: counts.get(key) ?? 0 });
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }

  return points;
}

function buildStageDistribution(applications: AnalyticsApplication[]): AnalyticsBucket[] {
  const counts = new Map<string, number>();
  for (const application of applications) {
    counts.set(application.stage, (counts.get(application.stage) ?? 0) + 1);
  }

  return APPLICATION_STAGE_ORDER.map((stage) => ({
    id: stage,
    label: humanizeEnum(stage),
    count: counts.get(stage) ?? 0,
    percent: toPercent(counts.get(stage) ?? 0, applications.length),
  }));
}

function buildSourceEffectiveness(applications: AnalyticsApplication[]): AnalyticsBucket[] {
  return APPLICATION_SOURCE_ORDER.map((source) => {
    const rows = applications.filter((application) => application.source === source);
    const response = summarizeResponse(rows);
    return {
      id: source,
      label: humanizeEnum(source),
      count: rows.length,
      percent: toPercent(rows.length, applications.length),
      responded: response.responded,
      rate: response.rate,
    };
  });
}

export async function getAnalyticsSnapshot(
  userId: string,
  query: AnalyticsQueryValues,
  timeZone = "UTC",
): Promise<AnalyticsSnapshot> {
  const { tenantIds, workspace } = await getAccessibleWorkspaces(userId);
  const today = startOfUtcDay(new Date());
  const window = resolveWindow(query.range, today);

  const targetRoles = await prisma.targetRole.findMany({
    where: { userId },
    select: { id: true, title: true, isActive: true },
    orderBy: [{ isActive: "desc" }, { title: "asc" }],
  });
  const selectedRole = query.roleId === "all" ? null : targetRoles.find((role) => role.id === query.roleId);
  if (query.roleId !== "all" && !selectedRole) {
    throw new ForbiddenError("That target role is not available to you.");
  }

  const roleOptions = targetRoles.map((role) => ({
    id: role.id,
    label: role.title,
    active: role.isActive,
  }));
  const selectedRoleIds = query.roleId === "all" ? targetRoles.map((role) => role.id) : [query.roleId];

  const applicationWhere: Prisma.ApplicationWhereInput = {
    userId,
    tenantId: { in: tenantIds },
    deletedAt: null,
  };
  if (query.roleId !== "all") applicationWhere.targetRoleId = query.roleId;
  if (window.start) {
    const start = new Date(window.start);
    const endExclusive = addUtcDays(today, 1);
    applicationWhere.OR = [
      { appliedAt: { gte: start, lt: endExclusive } },
      { appliedAt: null, createdAt: { gte: start, lt: endExclusive } },
    ];
  }

  const [applications, targetRoleSkills, profile] = await Promise.all([
    prisma.application.findMany({
      where: applicationWhere,
      select: {
        id: true,
        stage: true,
        outcome: true,
        source: true,
        appliedAt: true,
        createdAt: true,
      },
    }),
    prisma.targetRoleSkill.findMany({
      where: { targetRoleId: { in: selectedRoleIds } },
      select: { skillId: true, skill: { select: { name: true } } },
    }),
    prisma.profile.findUnique({ where: { userId }, select: { id: true } }),
  ]);

  const profileSkills = profile
    ? await prisma.profileSkill.findMany({
        where: { profileId: profile.id },
        select: { skillId: true },
      })
    : [];
  const documentedSkillIds = new Set(profileSkills.map((row) => row.skillId));
  const skillItems = new Map<string, AnalyticsSkillItem>();
  for (const row of targetRoleSkills) {
    if (!skillItems.has(row.skillId)) {
      skillItems.set(row.skillId, {
        id: row.skillId,
        name: row.skill.name,
        documented: documentedSkillIds.has(row.skillId),
      });
    }
  }
  const sortedSkillItems = Array.from(skillItems.values()).sort((left, right) =>
    left.name.localeCompare(right.name),
  );
  const documentedSkills = sortedSkillItems.filter((item) => item.documented).length;

  const userRoadmaps = await prisma.userRoadmap.findMany({
    where: {
      userId,
      tenantId: { in: tenantIds },
      status: { not: UserRoadmapStatus.ARCHIVED },
    },
    select: {
      id: true,
      roadmapId: true,
      roadmap: { select: { roleName: true } },
    },
    orderBy: { createdAt: "asc" },
  });
  const roadmapIds = Array.from(new Set(userRoadmaps.map((row) => row.roadmapId)));
  const roadmapTasks = await prisma.roadmapTask.findMany({
    where: { milestone: { roadmapId: { in: roadmapIds } } },
    select: { id: true, milestone: { select: { roadmapId: true } } },
  });
  const taskRoadmapIds = new Map(
    roadmapTasks.map((task) => [task.id, task.milestone.roadmapId]),
  );
  const completedRows = await prisma.userTaskProgress.findMany({
    where: {
      userId,
      status: TaskStatus.COMPLETED,
      userRoadmapId: { in: userRoadmaps.map((row) => row.id) },
      taskId: { in: roadmapTasks.map((task) => task.id) },
    },
    select: { taskId: true },
  });
  const completedTaskIds = new Set(completedRows.map((row) => row.taskId));

  const totalsByRoadmap = new Map<string, number>();
  const completedByRoadmap = new Map<string, number>();
  for (const task of roadmapTasks) {
    const roadmapId = task.milestone.roadmapId;
    totalsByRoadmap.set(roadmapId, (totalsByRoadmap.get(roadmapId) ?? 0) + 1);
  }
  for (const taskId of completedTaskIds) {
    const roadmapId = taskRoadmapIds.get(taskId);
    if (roadmapId) completedByRoadmap.set(roadmapId, (completedByRoadmap.get(roadmapId) ?? 0) + 1);
  }

  const roadmapItems: AnalyticsRoadmapItem[] = userRoadmaps.map((row) => {
    const totalTasks = totalsByRoadmap.get(row.roadmapId) ?? 0;
    const completedTasks = completedByRoadmap.get(row.roadmapId) ?? 0;
    return {
      id: row.roadmapId,
      label: row.roadmap.roleName || "Learning roadmap",
      totalTasks,
      completedTasks,
      percent: toPercent(completedTasks, totalTasks),
    };
  });
  const totalRoadmapTasks = roadmapItems.reduce((sum, item) => sum + item.totalTasks, 0);
  const completedRoadmapTasks = roadmapItems.reduce((sum, item) => sum + item.completedTasks, 0);

  const allActions = await getDashboardActions(userId, tenantIds, timeZone);
  const upcomingActions =
    query.roleId === "all"
      ? allActions
      : allActions.filter((action) => action.roleId === query.roleId);

  const responseCounts = summarizeResponse(applications);
  const response: AnalyticsResponseSummary = {
    ...responseCounts,
    formula: ANALYTICS_RESPONSE_FORMULA,
    explanation: ANALYTICS_RESPONSE_EXPLANATION,
  };

  return {
    generatedAt: new Date().toISOString(),
    workspace,
    window,
    filters: {
      rangeLabel: window.label,
      roleLabel: selectedRole?.title ?? "All target roles",
    },
    roles: roleOptions,
    summary: {
      applications: applications.length,
      ...responseCounts,
      documentedSkills,
      completedRoadmapTasks,
    },
    applicationsOverTime: buildApplicationsOverTime(applications, window, today),
    stageDistribution: buildStageDistribution(applications),
    sourceEffectiveness: buildSourceEffectiveness(applications),
    response,
    skillProgress: {
      roleLabel: selectedRole?.title ?? "All target roles",
      total: sortedSkillItems.length,
      documented: documentedSkills,
      percent: toPercent(documentedSkills, sortedSkillItems.length),
      items: sortedSkillItems,
      note: "A role skill counts only when it is saved in your profile. Resume text is never inferred.",
    },
    roadmapProgress: {
      totalTasks: totalRoadmapTasks,
      completedTasks: completedRoadmapTasks,
      percent: toPercent(completedRoadmapTasks, totalRoadmapTasks),
      items: roadmapItems,
      note: "Tasks count as complete only when you explicitly saved that status.",
    },
    upcomingActions,
    notes: [
      ANALYTICS_NOTICE,
      "Application charts use appliedAt when present, otherwise creation date.",
      "Upcoming actions show current scheduled work; the historical date range does not filter them.",
      "The role filter applies to application data, role skills, and actions linked to a target role.",
    ],
  };
}
