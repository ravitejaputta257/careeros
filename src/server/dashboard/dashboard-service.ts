import {
  ApplicationStage,
  DsaStatus,
  InterviewSessionStatus,
  TaskStatus,
} from "@prisma/client";
import { addUtcDays, dateKey, formatDateOnly, formatDateTime, startOfUtcDay } from "@/features/dashboard/format";
import type {
  ActivityPoint,
  DashboardAction,
  DashboardMetric,
  DashboardSnapshot,
  DashboardStage,
  RecentApplication,
} from "@/features/dashboard/types";
import { humanizeEnum } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getAccessibleWorkspaces } from "@/server/workspaces/workspace-service";

const ACTIVE_STAGES: ApplicationStage[] = [
  ApplicationStage.APPLIED,
  ApplicationStage.SCREENING,
  ApplicationStage.ASSESSMENT,
  ApplicationStage.INTERVIEW,
  ApplicationStage.OFFER,
];

const SOLVED_STATUSES: DsaStatus[] = [DsaStatus.SOLVED, DsaStatus.MASTERED];

const ACTIVE_INTERVIEW_STATUSES: InterviewSessionStatus[] = [
  InterviewSessionStatus.SCHEDULED,
  InterviewSessionStatus.IN_PROGRESS,
];

async function getActivity(
  userId: string,
  tenantIds: string[],
): Promise<{ points: ActivityPoint[]; total: number }> {
  const today = startOfUtcDay(new Date());
  const startDate = addUtcDays(today, -13);

  const [applicationMetrics, activityMetrics] = await Promise.all([
    prisma.dailyApplicationMetric.findMany({
      where: {
        userId,
        tenantId: { in: tenantIds },
        metricDate: { gte: startDate, lte: today },
      },
      select: { metricDate: true, count: true },
    }),
    prisma.dailyActivityMetric.findMany({
      where: {
        userId,
        tenantId: { in: tenantIds },
        metricDate: { gte: startDate, lte: today },
      },
      select: { metricDate: true, count: true },
    }),
  ]);

  const counts = new Map<string, number>();
  for (const row of [...applicationMetrics, ...activityMetrics]) {
    const key = dateKey(row.metricDate);
    counts.set(key, (counts.get(key) ?? 0) + row.count);
  }

  const points = Array.from({ length: 14 }, (_, index) => {
    const day = addUtcDays(startDate, index);
    const key = dateKey(day);
    return { date: key, label: formatDateOnly(day), count: counts.get(key) ?? 0 };
  });

  return { points, total: points.reduce((sum, point) => sum + point.count, 0) };
}

export async function getDashboardActions(
  userId: string,
  tenantIds: string[],
  timeZone: string,
): Promise<DashboardAction[]> {
  const now = new Date();
  const today = startOfUtcDay(now);
  const tomorrow = addUtcDays(today, 1);

  const [interviews, events, revisions] = await Promise.all([
    prisma.interviewSession.findMany({
      where: {
        userId,
        tenantId: { in: tenantIds },
        status: { in: ACTIVE_INTERVIEW_STATUSES },
        OR: [
          { scheduledAt: { gte: now } },
          { scheduledAt: null, status: { in: [InterviewSessionStatus.SCHEDULED, InterviewSessionStatus.IN_PROGRESS] } },
        ],
      },
      select: {
        id: true,
        title: true,
        scheduledAt: true,
        startedAt: true,
        createdAt: true,
        application: {
          select: {
            title: true,
            targetRoleId: true,
            company: { select: { name: true } },
          },
        },
      },
      orderBy: [{ scheduledAt: "asc" }, { createdAt: "desc" }],
      take: 6,
    }),
    prisma.calendarEvent.findMany({
      where: {
        userId,
        tenantId: { in: tenantIds },
        status: { in: ["CONFIRMED", "TENTATIVE"] },
        startAt: { gte: now },
        deletedAt: null,
      },
      select: {
        id: true,
        title: true,
        startAt: true,
        allDay: true,
        application: {
          select: {
            title: true,
            targetRoleId: true,
            company: { select: { name: true } },
          },
        },
      },
      orderBy: { startAt: "asc" },
      take: 6,
    }),
    prisma.revisionSchedule.findMany({
      where: {
        userId,
        tenantId: { in: tenantIds },
        OR: [
          { status: "SCHEDULED", dueAt: { gte: today, lt: tomorrow } },
          { status: "DUE", dueAt: { lt: tomorrow } },
        ],
      },
      select: {
        id: true,
        targetType: true,
        targetId: true,
        dueAt: true,
      },
      orderBy: { dueAt: "asc" },
      take: 6,
    }),
  ]);

  const dsaIds = revisions
    .filter((revision) => revision.targetType === "DSA_PROBLEM")
    .map((revision) => revision.targetId);
  const answerIds = revisions
    .filter((revision) => revision.targetType === "INTERVIEW_ANSWER")
    .map((revision) => revision.targetId);
  const noteIds = revisions
    .filter((revision) => revision.targetType === "NOTE")
    .map((revision) => revision.targetId);
  const roadmapTaskIds = revisions
    .filter((revision) => revision.targetType === "ROADMAP_TASK")
    .map((revision) => revision.targetId);

  const [dsaProblems, answers, notes, roadmapTasks] = await Promise.all([
    prisma.dsaProblem.findMany({
      where: {
        id: { in: dsaIds },
        userId,
        tenantId: { in: tenantIds },
        deletedAt: null,
      },
      select: { id: true, title: true },
    }),
    prisma.interviewAnswer.findMany({
      where: {
        id: { in: answerIds },
        session: { userId, tenantId: { in: tenantIds } },
      },
      select: { id: true, prompt: true },
    }),
    prisma.note.findMany({
      where: {
        id: { in: noteIds },
        userId,
        tenantId: { in: tenantIds },
        deletedAt: null,
      },
      select: { id: true, title: true },
    }),
    prisma.roadmapTask.findMany({
      where: {
        id: { in: roadmapTaskIds },
        userProgress: { some: { userId } },
      },
      select: { id: true, title: true },
    }),
  ]);

  const dsaTitles = new Map(dsaProblems.map((problem) => [problem.id, problem.title]));
  const answerPrompts = new Map(answers.map((answer) => [answer.id, answer.prompt]));
  const noteTitles = new Map(notes.map((note) => [note.id, note.title]));
  const roadmapTitles = new Map(roadmapTasks.map((task) => [task.id, task.title]));

  const actions: DashboardAction[] = [];

  for (const interview of interviews) {
    const linked = interview.application;
    const due = interview.scheduledAt ?? interview.startedAt ?? interview.createdAt;
    actions.push({
      id: `interview-${interview.id}`,
      kind: "interview",
      title: interview.title,
      detail: linked
        ? `${linked.company.name} · ${linked.title}`
        : "Interview practice session",
      dueLabel: formatDateTime(due, timeZone),
      dueAt: due.toISOString(),
      href: `/interviews/sessions/${interview.id}`,
      roleId: linked?.targetRoleId ?? null,
    });
  }

  for (const event of events) {
    actions.push({
      id: `calendar-${event.id}`,
      kind: "calendar",
      title: event.title,
      detail: event.application
        ? `${event.application.company.name} · ${event.application.title}`
        : event.allDay
          ? "All-day calendar event"
          : "Calendar event",
      dueLabel: formatDateTime(event.startAt, timeZone),
      dueAt: event.startAt.toISOString(),
      href: `/calendar/events/${event.id}`,
      roleId: event.application?.targetRoleId ?? null,
    });
  }

  for (const revision of revisions) {
    let title = "Scheduled revision";
    let detail = "Review item";
    let actionHref: string | undefined;

    switch (revision.targetType) {
      case "DSA_PROBLEM":
        title = dsaTitles.get(revision.targetId) ?? "DSA problem";
        detail = "DSA revision";
        actionHref = `/dsa/${revision.targetId}`;
        break;
      case "INTERVIEW_ANSWER": {
        const prompt = answerPrompts.get(revision.targetId);
        title = prompt ? prompt.slice(0, 90) : "Interview answer";
        detail = "Answer revision";
        break;
      }
      case "NOTE":
        title = noteTitles.get(revision.targetId) ?? "Note";
        detail = "Note revision";
        break;
      case "ROADMAP_TASK":
        title = roadmapTitles.get(revision.targetId) ?? "Roadmap task";
        detail = "Roadmap revision";
        break;
    }

    actions.push({
      id: `revision-${revision.id}`,
      kind: "revision",
      title,
      detail,
      dueLabel: formatDateOnly(revision.dueAt),
      dueAt: revision.dueAt.toISOString(),
      href: actionHref,
      roleId: null,
    });
  }

  return actions
    .sort((left, right) => new Date(left.dueAt).getTime() - new Date(right.dueAt).getTime())
    .slice(0, 6);
}

export async function getDashboardSnapshot(
  userId: string,
  timeZone = "UTC",
): Promise<DashboardSnapshot> {
  const { tenantIds, workspace } = await getAccessibleWorkspaces(userId);
  const baseWhere = { userId, tenantId: { in: tenantIds } };

  const [
    totalApplications,
    activeApplications,
    upcomingInterviews,
    solvedProblems,
    completedRoadmapTasks,
  ] = await Promise.all([
      prisma.application.count({
        where: { ...baseWhere, deletedAt: null },
      }),
      prisma.application.count({
        where: {
          ...baseWhere,
          archived: false,
          deletedAt: null,
          stage: { in: ACTIVE_STAGES },
        },
      }),
      prisma.interviewSession.count({
        where: {
          ...baseWhere,
          status: { in: ACTIVE_INTERVIEW_STATUSES },
          scheduledAt: { gte: new Date() },
        },
      }),
      prisma.dsaProblem.count({
        where: {
          ...baseWhere,
          deletedAt: null,
          status: { in: SOLVED_STATUSES },
        },
      }),
      prisma.userTaskProgress.count({
        where: {
          userId,
          status: TaskStatus.COMPLETED,
          userRoadmap: { tenantId: { in: tenantIds } },
        },
      }),
    ]);

  const [stageGroups, recentApplications] = await Promise.all([
    prisma.application.groupBy({
      by: ["stage"],
      where: { ...baseWhere, archived: false, deletedAt: null },
      _count: { _all: true },
    }),
    prisma.application.findMany({
      where: { ...baseWhere, deletedAt: null },
      select: {
        id: true,
        title: true,
        stage: true,
        appliedAt: true,
        updatedAt: true,
        company: { select: { name: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 5,
    }),
  ]);

  const stageCounts = new Map(stageGroups.map((group) => [group.stage, group._count._all]));
  const pipeline: DashboardStage[] = Object.values(ApplicationStage).map((stage) => ({
    stage,
    label: humanizeEnum(stage),
    count: stageCounts.get(stage) ?? 0,
  }));

  const recent: RecentApplication[] = recentApplications.map((application) => ({
    id: application.id,
    company: application.company.name,
    title: application.title,
    stage: application.stage,
    stageLabel: humanizeEnum(application.stage),
    appliedLabel: application.appliedAt ? formatDateOnly(application.appliedAt) : "Not applied",
    updatedLabel: formatDateOnly(application.updatedAt),
  }));

  const [nextActions, activity] = await Promise.all([
    getDashboardActions(userId, tenantIds, timeZone),
    getActivity(userId, tenantIds),
  ]);

  const metrics: DashboardMetric[] = [
    {
      id: "totalApplications",
      label: "Applications",
      value: totalApplications,
      hint: "All tracked applications",
    },
    {
      id: "activeApplications",
      label: "In progress",
      value: activeApplications,
      hint: "Applied through offer stage",
    },
    {
      id: "upcomingInterviews",
      label: "Upcoming interviews",
      value: upcomingInterviews,
      hint: "Scheduled practice and real interviews",
    },
    {
      id: "solvedProblems",
      label: "DSA solved",
      value: solvedProblems,
      hint: "Solved or mastered problems",
    },
    {
      id: "completedRoadmapTasks",
      label: "Roadmap tasks",
      value: completedRoadmapTasks,
      hint: "Tasks explicitly marked complete",
    },
  ];

  return {
    generatedAt: new Date().toISOString(),
    workspace: workspace
      ? {
          id: workspace.id,
          name: workspace.name,
          typeLabel: workspace.typeLabel,
        }
      : null,
    metrics,
    pipeline,
    recentApplications: recent,
    nextActions,
    activity: activity.points,
    activityTotal: activity.total,
  };
}
