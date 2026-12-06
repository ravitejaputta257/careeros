export const APPLICATION_STAGES = [
  "SAVED",
  "APPLIED",
  "SCREENING",
  "ASSESSMENT",
  "INTERVIEW",
  "OFFER",
  "REJECTED",
  "WITHDRAWN",
  "CLOSED",
] as const;

export const APPLICATION_SOURCES = [
  "JOB_BOARD",
  "REFERRAL",
  "COMPANY_SITE",
  "RECRUITER",
  "CAMPUS",
  "LINKEDIN",
  "COLD_EMAIL",
  "OTHER",
] as const;

export const APPLICATION_OUTCOMES = [
  "NONE",
  "OFFER",
  "REJECTED",
  "WITHDRAWN",
  "NO_RESPONSE",
  "ACCEPTED",
] as const;

export const APPLICATION_VIEWS = ["active", "archived", "all"] as const;

export const APPLICATION_SORTS = ["updated", "applied", "company", "title"] as const;

export const APPLICATION_ORDERS = ["asc", "desc"] as const;

export const APPLICATION_PAGE_SIZE = 20;

export type ApplicationStageValue = (typeof APPLICATION_STAGES)[number];
export type ApplicationSourceValue = (typeof APPLICATION_SOURCES)[number];
export type ApplicationOutcomeValue = (typeof APPLICATION_OUTCOMES)[number];
export type ApplicationViewValue = (typeof APPLICATION_VIEWS)[number];
export type ApplicationSortValue = (typeof APPLICATION_SORTS)[number];
export type ApplicationOrderValue = (typeof APPLICATION_ORDERS)[number];
