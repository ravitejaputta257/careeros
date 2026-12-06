export const ANALYTICS_RANGES = ["30d", "90d", "all"] as const;

export type AnalyticsRangeValue = (typeof ANALYTICS_RANGES)[number];

export const ANALYTICS_RANGE_LABELS: Record<AnalyticsRangeValue, string> = {
  "30d": "Last 30 days",
  "90d": "Last 90 days",
  all: "All time",
};

export const ANALYTICS_RANGE_BUCKETS: Record<AnalyticsRangeValue, "day" | "week" | "month"> = {
  "30d": "day",
  "90d": "week",
  all: "month",
};

export const APPLICATION_STAGE_ORDER = [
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

export const APPLICATION_SOURCE_ORDER = [
  "JOB_BOARD",
  "REFERRAL",
  "COMPANY_SITE",
  "RECRUITER",
  "CAMPUS",
  "LINKEDIN",
  "COLD_EMAIL",
  "OTHER",
] as const;

export const ANALYTICS_NOTICE =
  "Every figure comes from your saved records. CareerOS does not infer responses, predict selection chances, or show sample data.";

export const ANALYTICS_RESPONSE_FORMULA =
  "Response rate = responded applications ÷ eligible applications, shown as a percentage.";

export const ANALYTICS_RESPONSE_EXPLANATION =
  "Eligible applications were applied or later and were not withdrawn or closed by you. A rejection is a response and is shown separately; it is never counted as no response.";
