import type {
  CompletionItemId,
  EmploymentTypeValue,
  ProfilePrivacyValue,
  TargetRoleOrderValue,
  TargetRoleSortValue,
  TargetRoleActiveFilterValue,
} from "@/features/profile/constants";
import type { TargetRoleListQueryInput } from "@/features/profile/schemas";

export type CompletenessItem = {
  id: CompletionItemId;
  label: string;
  weight: number;
  complete: boolean;
  hint: string;
};

export type EducationItem = {
  id: string;
  institution: string;
  degree: string | null;
  fieldOfStudy: string | null;
  startDate: string;
  endDate: string;
  startDateLabel: string;
  endDateLabel: string;
  current: boolean;
  grade: string | null;
  description: string | null;
  sortOrder: number;
};

export type ExperienceItem = {
  id: string;
  company: string;
  title: string;
  employmentType: EmploymentTypeValue;
  employmentTypeLabel: string;
  location: string | null;
  startDate: string;
  endDate: string;
  startDateLabel: string;
  endDateLabel: string;
  current: boolean;
  description: string | null;
  sortOrder: number;
};

export type ProjectItem = {
  id: string;
  name: string;
  description: string | null;
  role: string | null;
  techStack: string[];
  url: string | null;
  repoUrl: string | null;
  startDate: string;
  endDate: string;
  startDateLabel: string;
  endDateLabel: string;
  sortOrder: number;
};

export type ProfileSkillItem = {
  skillId: string;
  name: string;
  category: string | null;
  proficiencyLevel: number | null;
  yearsOfExperience: string | null;
  sortOrder: number;
};

export type CertificationItem = {
  id: string;
  name: string;
  issuer: string | null;
  issuedAt: string;
  expiresAt: string;
  issuedLabel: string;
  expiresLabel: string;
  credentialId: string | null;
  credentialUrl: string | null;
  sortOrder: number;
};

export type ProfileLinkItem = {
  id: string;
  label: string;
  url: string;
  type: string | null;
  isPublic: boolean;
  sortOrder: number;
};

export type ProfileDetail = {
  id: string | null;
  headline: string;
  summary: string;
  location: string;
  website: string;
  linkedinUrl: string;
  githubUrl: string;
  privacy: ProfilePrivacyValue;
  privacyLabel: string;
  completeness: number;
  completion: CompletenessItem[];
  createdLabel: string;
  updatedLabel: string;
  education: EducationItem[];
  experiences: ExperienceItem[];
  projects: ProjectItem[];
  skills: ProfileSkillItem[];
  certifications: CertificationItem[];
  links: ProfileLinkItem[];
};

export type TargetRoleListQuery = TargetRoleListQueryInput & {
  q: string;
  active: TargetRoleActiveFilterValue;
  sort: TargetRoleSortValue;
  order: TargetRoleOrderValue;
  page: number;
  pageSize: number;
};

export type TargetRoleListItem = {
  id: string;
  title: string;
  locationPreference: string | null;
  workMode: string | null;
  salaryLabel: string | null;
  currency: string;
  priority: number;
  isActive: boolean;
  updatedLabel: string;
  skillCount: number;
};

export type TargetRoleList = {
  items: TargetRoleListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  query: TargetRoleListQuery;
};

export type TargetRoleOption = {
  id: string;
  title: string;
  isActive: boolean;
};

export type TargetRoleSkillItem = {
  skillId: string;
  name: string;
  category: string | null;
  importance: number;
};

export type TargetRoleDetail = {
  id: string;
  title: string;
  description: string;
  locationPreference: string;
  workMode: string;
  salaryMin: string;
  salaryMax: string;
  currency: string;
  salaryLabel: string | null;
  isActive: boolean;
  priority: number;
  skills: TargetRoleSkillItem[];
  createdLabel: string;
  updatedLabel: string;
};
