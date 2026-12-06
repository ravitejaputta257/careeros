import type { HealthReport } from "@/types/api";

export type AdminOverviewData = {
  health: HealthReport;
  counts: {
    users: number;
    activeUsers: number;
    suspendedUsers: number;
    activeSubscriptions: number;
    openCases: number;
    activeFlags: number;
    auditLast7Days: number;
  };
  subscriptions: Array<{ status: string; label: string; count: number }>;
  recentAudit: AuditListItem[];
  generatedAt: string;
};

export type AuditListItem = {
  id: string;
  action: string;
  actionLabel: string;
  actorId: string | null;
  actorLabel: string;
  targetType: string;
  targetId: string | null;
  contextSummary: string;
  occurredAt: string;
  occurredLabel: string;
  ipAddress: string | null;
};

export type AdminUserListItem = {
  id: string;
  name: string;
  email: string;
  status: string;
  statusLabel: string;
  platformRole: string;
  roleLabel: string;
  createdAt: string;
  createdLabel: string;
  lastLoginLabel: string;
  planKey: string | null;
  subscriptionStatus: string | null;
  subscriptionLabel: string | null;
};

export type AdminMembershipItem = {
  tenantId: string;
  tenantName: string;
  role: string;
  roleLabel: string;
  status: string;
};

export type AdminSubscriptionItem = {
  id: string;
  planKey: string;
  planName: string;
  status: string;
  statusLabel: string;
  currentPeriodEndLabel: string | null;
  cancelAtPeriodEnd: boolean;
};

export type AdminUserDetail = AdminUserListItem & {
  memberships: AdminMembershipItem[];
  subscriptions: AdminSubscriptionItem[];
  recentAudit: AuditListItem[];
  openCases: number;
};

export type FlagRuleItem = {
  id: string;
  scope: string;
  scopeLabel: string;
  scopeValue: string;
  enabled: boolean;
  createdLabel: string;
};

export type FlagListItem = {
  id: string;
  key: string;
  description: string | null;
  status: string;
  statusLabel: string;
  defaultEnabled: boolean;
  ruleCount: number;
  updatedLabel: string;
};

export type FlagDetail = FlagListItem & {
  rules: FlagRuleItem[];
  createdLabel: string;
};

export type FlagEvaluationItem = {
  key: string;
  enabled: boolean;
  source: string;
  statusLabel: string;
};

export type FlagEvaluationContext = {
  userId: string;
  tenantIds: string[];
  planKeys: string[];
  environment: "development" | "test" | "production";
};

export type SupportCaseListItem = {
  id: string;
  subject: string;
  status: string;
  statusLabel: string;
  priority: number;
  userEmail: string;
  assignedAdminEmail: string | null;
  messageCount: number;
  createdLabel: string;
  updatedLabel: string;
};

export type SupportMessageItem = {
  id: string;
  authorEmail: string | null;
  body: string;
  isInternal: boolean;
  createdLabel: string;
};

export type SupportCaseDetail = SupportCaseListItem & {
  description: string;
  userId: string;
  resolvedLabel: string | null;
  messages: SupportMessageItem[];
};

export type ImpersonationRequestStatus =
  | "PENDING"
  | "APPROVED"
  | "ACTIVE"
  | "STOPPED"
  | "EXPIRED";

export type ImpersonationRequestView = {
  id: string;
  status: ImpersonationRequestStatus;
  requesterId: string;
  requesterLabel: string;
  targetUserId: string;
  targetLabel: string;
  scope: string;
  scopeLabel: string;
  reason: string;
  durationMinutes: number;
  requestedAt: string;
  requestedLabel: string;
  approvedById: string | null;
  approvedByLabel: string | null;
  startedAt: string | null;
  expiresAt: string | null;
  expiresLabel: string | null;
  stoppedAt: string | null;
};

export type ImpersonationActiveView = {
  requestId: string;
  adminUserId: string;
  targetUserId: string;
  targetEmail: string;
  scope: string;
  scopeLabel: string;
  expiresAt: string;
  expiresLabel: string;
};
