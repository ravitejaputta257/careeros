export const PROFILE_PRIVACIES = ["PRIVATE", "INTERNAL", "SHAREABLE"] as const;
export const EMPLOYMENT_TYPES = [
  "FULL_TIME",
  "PART_TIME",
  "CONTRACT",
  "INTERNSHIP",
  "APPRENTICESHIP",
  "FREELANCE",
] as const;
export const TARGET_ROLE_ACTIVE_FILTERS = ["all", "active", "inactive"] as const;
export const TARGET_ROLE_SORTS = ["updated", "title", "priority"] as const;
export const TARGET_ROLE_ORDERS = ["asc", "desc"] as const;

export const TARGET_ROLE_PAGE_SIZE = 20;

export const COMPLETION_ITEMS = [
  { id: "basics", label: "Profile basics", weight: 20 },
  { id: "education", label: "Education", weight: 15 },
  { id: "experience", label: "Experience", weight: 20 },
  { id: "projects", label: "Projects", weight: 15 },
  { id: "skills", label: "Skills", weight: 15 },
  { id: "links", label: "Links", weight: 5 },
  { id: "targetRoles", label: "Target roles", weight: 10 },
] as const;

export type ProfilePrivacyValue = (typeof PROFILE_PRIVACIES)[number];
export type EmploymentTypeValue = (typeof EMPLOYMENT_TYPES)[number];
export type TargetRoleActiveFilterValue = (typeof TARGET_ROLE_ACTIVE_FILTERS)[number];
export type TargetRoleSortValue = (typeof TARGET_ROLE_SORTS)[number];
export type TargetRoleOrderValue = (typeof TARGET_ROLE_ORDERS)[number];
export type CompletionItemId = (typeof COMPLETION_ITEMS)[number]["id"];
