import {
  InterviewFeedbackSource,
  InterviewSessionMode,
  InterviewSessionStatus,
  Prisma,
} from "@prisma/client";
import {
  CURATED_QUESTION_SETS,
  CURATED_QUESTION_SET_IDS,
  INTERVIEW_RUBRIC_CRITERIA,
  INTERVIEW_RUBRIC_SCALE,
  INTERVIEW_SAFETY_REMINDER,
  INTERVIEW_SECONDS_PER_QUESTION,
} from "@/features/interview/constants";
import {
  interviewDifficultyLabel,
  interviewDifficultyVariant,
  interviewModeLabel,
  interviewStatusLabel,
  interviewStatusVariant,
} from "@/features/interview/format";
import {
  interviewRubricEnvelopeSchema,
  interviewStarEnvelopeSchema,
  type InterviewAnswerSaveValues,
  type InterviewQuestionSetListQueryValues,
  type InterviewRubricEnvelope,
  type InterviewSelfAssessmentValues,
  type InterviewSessionCreateValues,
  type InterviewSessionListQueryValues,
  type InterviewSessionStatusValues,
  type InterviewStarEnvelope,
  type InterviewStarFields,
} from "@/features/interview/schemas";
import type {
  InterviewAnswerView,
  InterviewApplicationOption,
  InterviewFilterOptions,
  InterviewSessionDetail,
  InterviewSessionListItem,
  InterviewSessionList,
  QuestionSetDetail,
  QuestionSetListItem,
  QuestionSetList,
} from "@/features/interview/types";
import { formatDateTime } from "@/lib/date";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { isUuid } from "@/lib/validation";
import { getAccessibleWorkspaces, ensurePersonalWorkspace } from "@/server/workspaces/workspace-service";

type WorkspaceOwner = { id: string; name: string | null; email: string };

function readTags(value: Prisma.JsonValue | null): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((tag): tag is string => typeof tag === "string");
}

function readStar(value: Prisma.JsonValue | null): InterviewStarFields | null {
  const parsed = interviewStarEnvelopeSchema.safeParse(value);
  return parsed.success ? parsed.data.star : null;
}

function readRubric(value: Prisma.JsonValue): InterviewRubricEnvelope | null {
  const parsed = interviewRubricEnvelopeSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

function renderStarAnswer(star: InterviewStarFields): string {
  return [
    `Situation: ${star.situation}`,
    `Task: ${star.task}`,
    `Action: ${star.action}`,
    `Result: ${star.result}`,
    `Reflection: ${star.reflection}`,
  ].join("\n\n");
}

let curatedCatalogPromise: Promise<void> | null = null;

async function seedCuratedCatalog(): Promise<void> {
  for (const set of Object.values(CURATED_QUESTION_SETS)) {
    await prisma.questionSet.upsert({
      where: { id: set.id },
      create: {
        id: set.id,
        name: set.name,
        roleName: set.roleName,
        category: set.category,
        isPublic: true,
        isCustom: false,
      },
      update: {
        name: set.name,
        roleName: set.roleName,
        category: set.category,
        isPublic: true,
        isCustom: false,
      },
    });

    for (const [index, question] of set.questions.entries()) {
      await prisma.interviewQuestion.upsert({
        where: { id: question.id },
        create: {
          id: question.id,
          tenantId: null,
          questionSetId: set.id,
          userId: null,
          prompt: question.prompt,
          category: question.category,
          difficulty: question.difficulty,
          tags: question.tags,
          isActive: true,
        },
        update: {
          tenantId: null,
          questionSetId: set.id,
          userId: null,
          prompt: question.prompt,
          category: question.category,
          difficulty: question.difficulty,
          tags: question.tags,
          isActive: true,
        },
      });

      await prisma.questionSetItem.upsert({
        where: {
          questionSetId_questionId: { questionSetId: set.id, questionId: question.id },
        },
        create: { questionSetId: set.id, questionId: question.id, sortOrder: index },
        update: { sortOrder: index },
      });
    }
  }
}

export function ensureCuratedQuestionSets(): Promise<void> {
  if (!curatedCatalogPromise) {
    curatedCatalogPromise = seedCuratedCatalog().catch((error) => {
      curatedCatalogPromise = null;
      throw error;
    });
  }
  return curatedCatalogPromise;
}

export async function listInterviewFilterOptions(): Promise<InterviewFilterOptions> {
  await ensureCuratedQuestionSets();
  const [sets, questions] = await Promise.all([
    prisma.questionSet.findMany({
      where: { id: { in: CURATED_QUESTION_SET_IDS }, isPublic: true, isCustom: false },
      select: { roleName: true, category: true },
    }),
    prisma.interviewQuestion.findMany({
      where: {
        questionSetId: { in: CURATED_QUESTION_SET_IDS },
        isActive: true,
      },
      select: { category: true },
      distinct: ["category"],
    }),
  ]);

  const roles = new Set<string>();
  const topics = new Set<string>();
  for (const set of sets) {
    if (set.roleName) roles.add(set.roleName);
    if (set.category) topics.add(set.category);
  }
  for (const question of questions) {
    if (question.category) topics.add(question.category);
  }

  return {
    roles: [...roles].sort((left, right) => left.localeCompare(right)),
    topics: [...topics].sort((left, right) => left.localeCompare(right)),
  };
}

function mapQuestionSet(
  row: {
    id: string;
    name: string;
    roleName: string | null;
    category: string | null;
    updatedAt: Date;
    questions: Array<{
      category: string | null;
      difficulty: string;
    }>;
  },
  timeZone: string,
): QuestionSetListItem {
  const questions = row.questions;
  return {
    id: row.id,
    name: row.name,
    roleName: row.roleName ?? "Any role",
    category: row.category ?? "General",
    roleLabel: row.roleName ?? "Any role",
    questionCount: questions.length,
    easyCount: questions.filter((question) => question.difficulty === "EASY").length,
    mediumCount: questions.filter((question) => question.difficulty === "MEDIUM").length,
    hardCount: questions.filter((question) => question.difficulty === "HARD").length,
    topics: [...new Set(questions.map((question) => question.category).filter((value): value is string => Boolean(value)))].sort(),
    updatedLabel: formatDateTime(row.updatedAt, timeZone),
  };
}

export async function listQuestionSets(
  query: InterviewQuestionSetListQueryValues,
  timeZone = "UTC",
): Promise<QuestionSetList> {
  await ensureCuratedQuestionSets();

  const filters: Prisma.QuestionSetWhereInput[] = [];
  if (query.topic !== "ALL") {
    filters.push({
      OR: [
        { category: { equals: query.topic, mode: "insensitive" } },
        {
          questions: {
            some: { isActive: true, category: { equals: query.topic, mode: "insensitive" } },
          },
        },
      ],
    });
  }
  if (query.difficulty !== "ALL") {
    filters.push({ questions: { some: { isActive: true, difficulty: query.difficulty } } });
  }

  const where: Prisma.QuestionSetWhereInput = {
    id: { in: CURATED_QUESTION_SET_IDS },
    isPublic: true,
    isCustom: false,
    ...(filters.length > 0 ? { AND: filters } : {}),
    ...(query.role !== "ALL"
      ? { roleName: { equals: query.role, mode: "insensitive" } }
      : {}),
    ...(query.q
      ? {
          OR: [
            { name: { contains: query.q, mode: "insensitive" } },
            { roleName: { contains: query.q, mode: "insensitive" } },
            { category: { contains: query.q, mode: "insensitive" } },
            {
              questions: {
                some: {
                  isActive: true,
                  OR: [
                    { prompt: { contains: query.q, mode: "insensitive" } },
                    { category: { contains: query.q, mode: "insensitive" } },
                  ],
                },
              },
            },
          ],
        }
      : {}),
  };

  const [rows, total] = await prisma.$transaction([
    prisma.questionSet.findMany({
      where,
      orderBy: [{ roleName: "asc" }, { name: "asc" }],
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      select: {
        id: true,
        name: true,
        roleName: true,
        category: true,
        updatedAt: true,
        questions: { where: { isActive: true }, select: { category: true, difficulty: true } },
      },
    }),
    prisma.questionSet.count({ where }),
  ]);

  return {
    items: rows.map((row) => mapQuestionSet(row, timeZone)),
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    query,
  };
}

export async function getQuestionSetDetail(
  questionSetId: string,
  timeZone = "UTC",
): Promise<QuestionSetDetail | null> {
  if (!isUuid(questionSetId)) return null;
  await ensureCuratedQuestionSets();

  if (!CURATED_QUESTION_SET_IDS.includes(questionSetId)) return null;
  const row = await prisma.questionSet.findFirst({
    where: {
      id: questionSetId,
      isPublic: true,
      isCustom: false,
    },
    select: {
      id: true,
      name: true,
      roleName: true,
      category: true,
      updatedAt: true,
      questions: { where: { isActive: true }, select: { category: true, difficulty: true } },
      items: {
        orderBy: { sortOrder: "asc" },
        select: {
          question: {
            select: {
              id: true,
              prompt: true,
              category: true,
              difficulty: true,
              tags: true,
              isActive: true,
            },
          },
        },
      },
    },
  });
  if (!row) return null;

  return {
    ...mapQuestionSet(row, timeZone),
    questions: row.items
      .filter((item) => item.question.isActive)
      .map((item) => ({
        id: item.question.id,
        prompt: item.question.prompt,
        category: item.question.category ?? "General",
        difficulty: item.question.difficulty as QuestionSetDetail["questions"][number]["difficulty"],
        difficultyLabel: interviewDifficultyLabel(item.question.difficulty),
        difficultyVariant: interviewDifficultyVariant(item.question.difficulty),
        tags: readTags(item.question.tags),
      })),
  };
}

export async function listInterviewApplicationOptions(
  userId: string,
): Promise<InterviewApplicationOption[]> {
  const { tenantIds } = await getAccessibleWorkspaces(userId);
  const rows = await prisma.application.findMany({
    where: { userId, tenantId: { in: tenantIds }, deletedAt: null, archived: false },
    orderBy: { updatedAt: "desc" },
    take: 100,
    select: { id: true, title: true, company: { select: { name: true } } },
  });
  return rows.map((row) => ({ id: row.id, label: `${row.company.name} · ${row.title}` }));
}

export async function createInterviewSession(
  owner: WorkspaceOwner,
  input: InterviewSessionCreateValues,
): Promise<string> {
  const { tenantIds, workspace } = await getAccessibleWorkspaces(owner.id);
  const tenant = workspace ?? (await ensurePersonalWorkspace(owner));
  const now = new Date();

  let questionSetId: string | null = null;
  let practiceQuestions: Array<{ questionId: string | null; prompt: string }> = [];
  let defaultTitle = "Interview practice";

  if (input.questionSetId) {
    if (!isUuid(input.questionSetId)) throw new NotFoundError("Question set not found.");
    if (!CURATED_QUESTION_SET_IDS.includes(input.questionSetId)) {
      throw new NotFoundError("Question set not found.");
    }
    const set = await prisma.questionSet.findFirst({
      where: {
        id: input.questionSetId,
        isPublic: true,
        isCustom: false,
      },
      select: {
        name: true,
        items: {
          orderBy: { sortOrder: "asc" },
          select: { question: { select: { id: true, prompt: true, isActive: true } } },
        },
      },
    });
    if (!set) throw new NotFoundError("Question set not found.");
    const activeItems = set.items.filter((item) => item.question.isActive);
    if (activeItems.length === 0) throw new NotFoundError("Question set has no active questions.");
    questionSetId = input.questionSetId;
    practiceQuestions = activeItems.map((item) => ({
      questionId: item.question.id,
      prompt: item.question.prompt,
    }));
    defaultTitle = `${set.name} practice`;
  } else if (input.customPrompt) {
    practiceQuestions = [{ questionId: null, prompt: input.customPrompt }];
    defaultTitle = "Custom interview practice";
  } else {
    throw new NotFoundError("Choose a question set or enter a custom prompt.");
  }

  let applicationId: string | null = null;
  if (input.applicationId) {
    if (!isUuid(input.applicationId)) throw new NotFoundError("Application not found.");
    const application = await prisma.application.findFirst({
      where: {
        id: input.applicationId,
        userId: owner.id,
        tenantId: { in: tenantIds },
        deletedAt: null,
      },
      select: { id: true },
    });
    if (!application) throw new NotFoundError("Application not found.");
    applicationId = application.id;
  }

  const session = await prisma.interviewSession.create({
    data: {
      tenantId: tenant.id,
      userId: owner.id,
      applicationId,
      questionSetId,
      title: input.title?.trim() || defaultTitle,
      mode: input.mode === "TIMED" ? InterviewSessionMode.TIMED : InterviewSessionMode.TEXT,
      status: InterviewSessionStatus.SCHEDULED,
      answers: {
        create: practiceQuestions.map((question, index) => ({
          questionId: question.questionId,
          prompt: question.prompt,
          answer: "",
          timeSpentSec: 0,
          createdAt: new Date(now.getTime() + index * 1000),
        })),
      },
    },
    select: { id: true },
  });

  return session.id;
}

async function fetchSession(userId: string, sessionId: string) {
  if (!isUuid(sessionId)) return null;
  const { tenantIds } = await getAccessibleWorkspaces(userId);
  return prisma.interviewSession.findFirst({
    where: { id: sessionId, userId, tenantId: { in: tenantIds } },
    include: {
      application: { select: { id: true, title: true, company: { select: { name: true } } } },
      questionSet: { select: { id: true, name: true } },
      answers: {
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        include: { feedback: { orderBy: { createdAt: "desc" } } },
      },
    },
  });
}

type SessionRow = NonNullable<Awaited<ReturnType<typeof fetchSession>>>;

async function requireSession(userId: string, sessionId: string): Promise<SessionRow> {
  const session = await fetchSession(userId, sessionId);
  if (!session) throw new NotFoundError("Interview session not found.");
  return session;
}

type SessionListItemRow = {
  id: string;
  title: string;
  status: string;
  mode: string;
  createdAt: Date;
  updatedAt: Date;
  application: { title: string; company: { name: string } } | null;
  questionSet: { name: string } | null;
  answers: Array<{ answer: string; feedback: Array<{ id: string }> }>;
};

function mapSessionListItem(row: SessionListItemRow, timeZone: string): InterviewSessionListItem {
  return {
    id: row.id,
    title: row.title,
    status: row.status as InterviewSessionListItem["status"],
    statusLabel: interviewStatusLabel(row.status),
    statusVariant: interviewStatusVariant(row.status),
    mode: row.mode as InterviewSessionListItem["mode"],
    modeLabel: interviewModeLabel(row.mode),
    applicationTitle: row.application
      ? `${row.application.company.name} · ${row.application.title}`
      : null,
    questionSetName: row.questionSet?.name ?? null,
    questionCount: row.answers.length,
    answeredCount: row.answers.filter((answer) => answer.answer.trim().length > 0).length,
    assessedCount: row.answers.filter((answer) => answer.feedback.length > 0).length,
    createdLabel: formatDateTime(row.createdAt, timeZone),
    updatedLabel: formatDateTime(row.updatedAt, timeZone),
  };
}

export async function listInterviewSessions(
  userId: string,
  query: InterviewSessionListQueryValues,
  timeZone = "UTC",
): Promise<InterviewSessionList> {
  const { tenantIds } = await getAccessibleWorkspaces(userId);
  const where: Prisma.InterviewSessionWhereInput = {
    userId,
    tenantId: { in: tenantIds },
    ...(query.status !== "ALL" ? { status: query.status } : {}),
    ...(query.mode !== "ALL" ? { mode: query.mode } : {}),
    ...(query.q
      ? {
          OR: [
            { title: { contains: query.q, mode: "insensitive" } },
            { application: { title: { contains: query.q, mode: "insensitive" } } },
            { application: { company: { name: { contains: query.q, mode: "insensitive" } } } },
            { questionSet: { name: { contains: query.q, mode: "insensitive" } } },
            { answers: { some: { prompt: { contains: query.q, mode: "insensitive" } } } },
          ],
        }
      : {}),
  };

  const [rows, total] = await prisma.$transaction([
    prisma.interviewSession.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      select: {
        id: true,
        title: true,
        status: true,
        mode: true,
        createdAt: true,
        updatedAt: true,
        application: { select: { title: true, company: { select: { name: true } } } },
        questionSet: { select: { name: true } },
        answers: {
          select: { answer: true, feedback: { where: { source: "SELF" }, select: { id: true } } },
        },
      },
    }),
    prisma.interviewSession.count({ where }),
  ]);

  return {
    items: rows.map((row) => mapSessionListItem(row, timeZone)),
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    query,
  };
}

function mapAnswer(
  answer: SessionRow["answers"][number],
  timeZone: string,
): InterviewAnswerView {
  const selfFeedback =
    answer.feedback.find((item) => item.source === InterviewFeedbackSource.SELF) ?? null;
  const rubric = selfFeedback ? readRubric(selfFeedback.rubric) : null;

  return {
    id: answer.id,
    prompt: answer.prompt,
    star: readStar(answer.selfRating),
    answer: answer.answer,
    timeSpentSec: answer.timeSpentSec,
    updatedLabel: formatDateTime(answer.updatedAt, timeZone),
    feedback:
      selfFeedback && rubric && selfFeedback.overallScore
        ? {
            id: selfFeedback.id,
            overallScore: selfFeedback.overallScore.toNumber(),
            rubric,
            createdLabel: formatDateTime(selfFeedback.createdAt, timeZone),
          }
        : null,
  };
}

function mapSessionDetail(session: SessionRow, timeZone: string): InterviewSessionDetail {
  const base = mapSessionListItem(
    {
      id: session.id,
      title: session.title,
      status: session.status,
      mode: session.mode,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
      application: session.application
        ? {
            title: session.application.title,
            company: { name: session.application.company.name },
          }
        : null,
      questionSet: session.questionSet ? { name: session.questionSet.name } : null,
      answers: session.answers.map((answer) => ({
        answer: answer.answer,
        feedback: answer.feedback.filter((item) => item.source === InterviewFeedbackSource.SELF),
      })),
    },
    timeZone,
  );

  return {
    ...base,
    applicationId: session.application?.id ?? null,
    questionSetId: session.questionSet?.id ?? null,
    durationSec: INTERVIEW_SECONDS_PER_QUESTION * Math.max(1, session.answers.length),
    startedAtIso: session.startedAt?.toISOString() ?? null,
    answers: session.answers.map((answer) => mapAnswer(answer, timeZone)),
    safetyReminder: INTERVIEW_SAFETY_REMINDER,
  };
}

export async function getInterviewSessionDetail(
  userId: string,
  sessionId: string,
  timeZone = "UTC",
): Promise<InterviewSessionDetail | null> {
  const session = await requireSession(userId, sessionId);
  return mapSessionDetail(session, timeZone);
}

export async function startInterviewSession(
  userId: string,
  sessionId: string,
  timeZone = "UTC",
): Promise<InterviewSessionDetail> {
  const session = await requireSession(userId, sessionId);
  if (session.status !== InterviewSessionStatus.SCHEDULED) {
    throw new ConflictError("This session has already been started or closed.");
  }
  await prisma.interviewSession.update({
    where: { id: session.id },
    data: { status: InterviewSessionStatus.IN_PROGRESS, startedAt: new Date() },
  });
  return mapSessionDetail(await requireSession(userId, sessionId), timeZone);
}

export async function setInterviewSessionStatus(
  userId: string,
  sessionId: string,
  input: InterviewSessionStatusValues,
  timeZone = "UTC",
): Promise<InterviewSessionDetail> {
  const session = await requireSession(userId, sessionId);

  if (input.status === "COMPLETED" && session.status !== InterviewSessionStatus.IN_PROGRESS) {
    throw new ConflictError("Start the session before completing it.");
  }
  if (
    input.status === "CANCELED" &&
    (session.status === InterviewSessionStatus.CANCELED ||
      session.status === InterviewSessionStatus.COMPLETED)
  ) {
    throw new ConflictError("This session is already closed.");
  }

  await prisma.interviewSession.update({
    where: { id: session.id },
    data: {
      status:
        input.status === "COMPLETED"
          ? InterviewSessionStatus.COMPLETED
          : InterviewSessionStatus.CANCELED,
      completedAt: input.status === "COMPLETED" ? new Date() : null,
    },
  });

  return mapSessionDetail(await requireSession(userId, sessionId), timeZone);
}

export async function saveInterviewAnswer(
  userId: string,
  sessionId: string,
  answerId: string,
  input: InterviewAnswerSaveValues,
  timeZone = "UTC",
): Promise<InterviewSessionDetail> {
  const session = await requireSession(userId, sessionId);
  if (session.status !== InterviewSessionStatus.IN_PROGRESS) {
    throw new ConflictError("Start the session before saving answers.");
  }
  if (!isUuid(answerId)) throw new NotFoundError("Interview answer not found.");
  const answer = await prisma.interviewAnswer.findFirst({
    where: { id: answerId, sessionId: session.id },
    select: { id: true },
  });
  if (!answer) throw new NotFoundError("Interview answer not found.");

  const envelope: InterviewStarEnvelope = interviewStarEnvelopeSchema.parse({
    schemaVersion: "1",
    star: {
      situation: input.situation,
      task: input.task,
      action: input.action,
      result: input.result,
      reflection: input.reflection,
    },
    savedAt: new Date().toISOString(),
  });

  await prisma.interviewAnswer.update({
    where: { id: answer.id },
    data: {
      answer: renderStarAnswer(envelope.star),
      selfRating: envelope,
      timeSpentSec: input.timeSpentSec,
    },
  });

  return mapSessionDetail(await requireSession(userId, sessionId), timeZone);
}

export async function saveInterviewSelfAssessment(
  userId: string,
  sessionId: string,
  answerId: string,
  input: InterviewSelfAssessmentValues,
  timeZone = "UTC",
): Promise<InterviewSessionDetail> {
  const session = await requireSession(userId, sessionId);
  if (session.status !== InterviewSessionStatus.IN_PROGRESS) {
    throw new ConflictError("Start the session before assessing answers.");
  }
  if (!isUuid(answerId)) throw new NotFoundError("Interview answer not found.");
  const answer = await prisma.interviewAnswer.findFirst({
    where: { id: answerId, sessionId: session.id },
    select: { id: true, answer: true },
  });
  if (!answer) throw new NotFoundError("Interview answer not found.");
  if (!answer.answer.trim()) {
    throw new ConflictError("Save the answer before assessing it.");
  }

  const ratings = {
    clarity: input.clarity,
    relevance: input.relevance,
    evidence: input.evidence,
    confidence: input.confidence,
  };
  const overallScore =
    Math.round((Object.values(ratings).reduce((sum, rating) => sum + rating, 0) / 4) * 100) / 100;
  const rubric = interviewRubricEnvelopeSchema.parse({
    schemaVersion: "1",
    criteria: INTERVIEW_RUBRIC_CRITERIA.map((criterion) => ({
      key: criterion.key,
      label: criterion.label,
      rating: ratings[criterion.key],
      maxRating: INTERVIEW_RUBRIC_SCALE.max,
    })),
    overallScore,
    formula: "Average of four 1-5 ratings",
    ...(input.notes ? { notes: input.notes } : {}),
  });

  await prisma.$transaction([
    prisma.interviewFeedback.deleteMany({
      where: { answerId: answer.id, source: InterviewFeedbackSource.SELF },
    }),
    prisma.interviewFeedback.create({
      data: {
        answerId: answer.id,
        sessionId: session.id,
        source: InterviewFeedbackSource.SELF,
        rubric,
        overallScore: new Prisma.Decimal(overallScore),
      },
    }),
  ]);

  return mapSessionDetail(await requireSession(userId, sessionId), timeZone);
}

export { INTERVIEW_SAFETY_REMINDER };
