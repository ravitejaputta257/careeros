export const RESUME_SECTION_TYPES = [
  "SUMMARY",
  "EXPERIENCE",
  "EDUCATION",
  "PROJECTS",
  "SKILLS",
  "CERTIFICATIONS",
  "AWARDS",
  "PUBLICATIONS",
  "LANGUAGES",
  "LINKS",
  "CUSTOM",
] as const;

export type ResumeSectionTypeValue = (typeof RESUME_SECTION_TYPES)[number];

export const RESUME_SECTION_LABELS: Record<ResumeSectionTypeValue, string> = {
  SUMMARY: "Summary",
  EXPERIENCE: "Experience",
  EDUCATION: "Education",
  PROJECTS: "Projects",
  SKILLS: "Skills",
  CERTIFICATIONS: "Certifications",
  AWARDS: "Awards",
  PUBLICATIONS: "Publications",
  LANGUAGES: "Languages",
  LINKS: "Links",
  CUSTOM: "Custom",
};

export const RESUME_VERSION_STATUSES = ["DRAFT", "ACTIVE", "SUBMITTED", "ARCHIVED"] as const;
export type ResumeVersionStatusValue = (typeof RESUME_VERSION_STATUSES)[number];

export const RESUME_VERSION_STATUS_LABELS: Record<ResumeVersionStatusValue, string> = {
  DRAFT: "Draft",
  ACTIVE: "Active",
  SUBMITTED: "Submitted",
  ARCHIVED: "Archived",
};

export const RESUME_VERSION_STATUS_VARIANTS: Record<
  ResumeVersionStatusValue,
  "default" | "success" | "warning" | "outline"
> = {
  DRAFT: "outline",
  ACTIVE: "success",
  SUBMITTED: "warning",
  ARCHIVED: "outline",
};

export const RESUME_TEMPLATE_KEYS = ["standard", "compact"] as const;
export type ResumeTemplateKey = (typeof RESUME_TEMPLATE_KEYS)[number];

export const RESUME_TEMPLATES: Record<
  ResumeTemplateKey,
  {
    name: string;
    description: string;
    category: string;
    config: {
      density: "comfortable" | "compact";
      accent: string;
      fontFamily: "Helvetica" | "Courier";
      showRule: boolean;
    };
  }
> = {
  standard: {
    name: "Standard ATS",
    description: "A balanced single-column layout with clear headings and selectable text.",
    category: "ATS",
    config: { density: "comfortable", accent: "#3f46c9", fontFamily: "Helvetica", showRule: true },
  },
  compact: {
    name: "Compact ATS",
    description: "A tighter single-column layout for candidates who need more on one page.",
    category: "ATS",
    config: { density: "compact", accent: "#334155", fontFamily: "Helvetica", showRule: true },
  },
};

export const RESUME_SORTS = ["updated", "name", "created"] as const;
export type ResumeSortValue = (typeof RESUME_SORTS)[number];
export const RESUME_ORDERS = ["asc", "desc"] as const;
export type ResumeOrderValue = (typeof RESUME_ORDERS)[number];

export const RESUME_QUALITY_LIMITS = {
  minSummaryCharacters: 80,
  minBulletCharacters: 25,
  maxBulletsPerItem: 6,
  maxItemsPerSection: 8,
} as const;

export const DEFAULT_RESUME_PAGE_SIZE = 10;
