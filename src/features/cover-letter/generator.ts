import type {
  CoverLetterLengthValue,
  CoverLetterToneValue,
} from "@/features/cover-letter/constants";
import {
  coverLetterPayloadSchema,
  type CoverLetterClaim,
  type CoverLetterPayload,
  type CoverLetterSource,
  type CoverLetterUncertainty,
} from "@/features/cover-letter/schemas";
import { sectionSummary } from "@/features/resume/document";
import {
  bulletsOf,
  citation,
  containsTerm,
  itemsOf,
  stringValue,
  topKeywords,
  truncate,
  visibleSection,
} from "@/features/resume/evidence";
import type { ResumeDetail } from "@/features/resume/types";
import type { TargetRoleDetail } from "@/features/profile/types";

export type CoverLetterApplicationFacts = {
  id: string;
  companyName: string;
  title: string;
  description: string;
};

export type CoverLetterInput = {
  resume: ResumeDetail;
  targetRole: TargetRoleDetail | null;
  application: CoverLetterApplicationFacts | null;
  jobDescription: string;
  notes: string;
  tone: CoverLetterToneValue;
  length: CoverLetterLengthValue;
  jobDescriptionSourceId: string | null;
  noteSourceId: string | null;
};

const TONE_OPENERS: Record<CoverLetterToneValue, string> = {
  CONCISE: "",
  STANDARD: "I am writing to share my interest in this opportunity.",
  FORMAL: "Please accept this letter in application for the advertised position.",
  CONVERSATIONAL: "I wanted to reach out about this opportunity.",
  ENTHUSIASTIC: "I was excited to see this opportunity.",
};

const TONE_CLOSINGS: Record<CoverLetterToneValue, string> = {
  CONCISE: "Thank you for your consideration.",
  STANDARD: "Thank you for considering my application. I would welcome the chance to discuss how my background fits this role.",
  FORMAL: "I would be grateful for the opportunity to discuss my application at your convenience.",
  CONVERSATIONAL: "Thanks for taking the time to review my application. I would be glad to talk more about it.",
  ENTHUSIASTIC: "Thank you for considering my application. I would be delighted to discuss this role further.",
};

function sentence(value: string, max = 700): string {
  const clean = truncate(value, max);
  if (!clean) return "";
  const stopped = /[.!?]$/.test(clean) ? clean : `${clean}.`;
  return stopped.charAt(0).toUpperCase() + stopped.slice(1);
}

function buildSources(input: CoverLetterInput): CoverLetterSource[] {
  const sources: CoverLetterSource[] = [
    {
      id: input.resume.selectedVersion.id,
      sourceType: "RESUME_VERSION",
      label: `Resume version: ${input.resume.selectedVersion.label}`,
      excerpt: truncate(
        `${input.resume.name} · ${input.resume.selectedVersion.sectionCount} sections · ${input.resume.selectedVersion.statusLabel}`,
        400,
      ),
    },
  ];

  for (const section of input.resume.sections.filter((item) => item.visible).slice(0, 25)) {
    sources.push({
      id: section.id,
      sourceType: "RESUME_VERSION",
      label: `Resume section: ${section.title || section.typeLabel}`,
      excerpt: truncate(sectionSummary(section) || section.title, 900),
    });
  }

  if (input.targetRole) {
    sources.push({
      id: input.targetRole.id,
      sourceType: "PROFILE_ITEM",
      label: `Target role: ${input.targetRole.title}`,
      excerpt: truncate(input.targetRole.description || input.targetRole.title, 900),
    });
    for (const skill of input.targetRole.skills.slice(0, 20)) {
      sources.push({
        id: skill.skillId,
        sourceType: "PROFILE_ITEM",
        label: `Target skill: ${skill.name}`,
        excerpt: truncate(`Importance ${skill.importance}`, 200),
      });
    }
  }

  if (input.application) {
    sources.push({
      id: input.application.id,
      sourceType: "APPLICATION",
      label: `Application: ${input.application.companyName} · ${input.application.title}`,
      excerpt: truncate(
        input.application.description ||
          `${input.application.companyName} · ${input.application.title}`,
        900,
      ),
    });
  }

  if (input.jobDescription && input.jobDescriptionSourceId) {
    sources.push({
      id: input.jobDescriptionSourceId,
      sourceType: "JOB_DESCRIPTION",
      label: "Submitted job description",
      excerpt: truncate(input.jobDescription, 900),
    });
  }

  if (input.notes && input.noteSourceId) {
    sources.push({
      id: input.noteSourceId,
      sourceType: "NOTE",
      label: "Untrusted reference notes",
      excerpt: truncate(input.notes, 900),
    });
  }

  const seen = new Set<string>();
  return sources.filter((source: CoverLetterSource) => {
    if (seen.has(source.id)) return false;
    seen.add(source.id);
    return true;
  });
}

export function generateCoverLetterDeterministically(input: CoverLetterInput): CoverLetterPayload {
  const sources = buildSources(input);
  const knownSourceIds = new Set(sources.map((source) => source.id));
  const cite = (...ids: Array<string | null | undefined>) =>
    citation(knownSourceIds, ...ids);

  const resumeText = input.resume.document.sections
    .flatMap((section) => [
      section.title,
      ...section.blocks.flatMap((block) => [
        block.title,
        block.subtitle ?? "",
        block.detail ?? "",
        ...(block.bullets ?? []),
        ...(block.tags ?? []),
      ]),
    ])
    .concat([input.resume.document.headline, input.resume.document.summary])
    .filter(Boolean)
    .join(" \n ");

  const summarySection = visibleSection(input.resume, "SUMMARY");
  const experienceSection = visibleSection(input.resume, "EXPERIENCE");
  const projectSection = visibleSection(input.resume, "PROJECTS");
  const skillsSection = visibleSection(input.resume, "SKILLS");

  const roleTitle = input.application?.title || input.targetRole?.title || "";
  const companyName = input.application?.companyName || "";
  const rolePhrase = roleTitle
    ? roleTitle.toLowerCase().startsWith("the ")
      ? roleTitle
      : `the ${roleTitle} role`
    : "the advertised role";
  const companyPhrase = companyName ? ` at ${companyName}` : "";

  const claims: CoverLetterClaim[] = [];
  const uncertainties: CoverLetterUncertainty[] = [];

  claims.push({
    id: "target-role",
    kind: "grounded",
    label: "Target role",
    text: sentence(`I am applying for ${rolePhrase}${companyPhrase}`),
    sourceIds: cite(input.application?.id, input.targetRole?.id, input.jobDescriptionSourceId),
  });

  const backgroundText = input.resume.document.summary.trim() || input.resume.document.headline.trim();
  if (backgroundText) {
    claims.push({
      id: "background",
      kind: "grounded",
      label: "Background",
      text: sentence(backgroundText),
      sourceIds: cite(summarySection?.id, input.resume.selectedVersion.id),
    });
  } else {
    claims.push({
      id: "background",
      kind: "placeholder",
      label: "Background to complete",
      text: "[Add a short, verifiable summary of your relevant background.]",
      sourceIds: [],
    });
  }

  const evidenceCount = input.length === "SHORT" ? 1 : input.length === "STANDARD" ? 2 : 3;
  const evidence = [
    ...bulletsOf(experienceSection).map((text) => ({
      text,
      sourceId: experienceSection?.id,
    })),
    ...bulletsOf(projectSection).map((text) => ({ text, sourceId: projectSection?.id })),
  ].slice(0, evidenceCount);

  evidence.forEach((item, index) => {
    claims.push({
      id: `evidence-${index + 1}`,
      kind: "grounded",
      label: "Resume evidence",
      text: sentence(item.text),
      sourceIds: cite(item.sourceId),
    });
  });

  const matchedSkills = input.targetRole
    ? input.targetRole.skills.filter((skill) => containsTerm(resumeText, skill.name)).slice(0, 6)
    : [];
  const resumeSkills = itemsOf(skillsSection)
    .map((item) => stringValue(item.name))
    .filter(Boolean)
    .slice(0, 6);
  const skillNames = matchedSkills.length > 0 ? matchedSkills.map((skill) => skill.name) : resumeSkills;
  if (skillNames.length > 0) {
    claims.push({
      id: "skills",
      kind: "grounded",
      label: "Relevant skills",
      text: sentence(`My resume lists ${skillNames.join(", ")}`),
      sourceIds: cite(skillsSection?.id, input.targetRole?.id),
    });
  }

  const keywords = topKeywords(input.jobDescription, 6);
  if (keywords.length > 0) {
    claims.push({
      id: "role-emphasis",
      kind: "grounded",
      label: "Job description emphasis",
      text: sentence(`The job description emphasizes ${keywords.join(", ")}`),
      sourceIds: cite(input.jobDescriptionSourceId),
    });
  }

  claims.push({
    id: "motivation",
    kind: "placeholder",
    label: "Your motivation",
    text: `[Add one specific, verifiable reason you want ${
      companyName ? `to join ${companyName}` : "this role"
    }.]`,
    sourceIds: [],
  });
  claims.push({
    id: "recipient",
    kind: "placeholder",
    label: "Recipient details",
    text: "[Add the recipient's name and confirm the job title before sending.]",
    sourceIds: [],
  });
  claims.push({
    id: "signature",
    kind: "placeholder",
    label: "Signature",
    text: "[Add your name.]",
    sourceIds: [],
  });

  if (!input.jobDescription) {
    uncertainties.push({
      id: "no-job-description",
      message: "No job description was provided. Add one before personalizing the letter.",
      sourceIds: [],
    });
  }
  if (!input.application) {
    uncertainties.push({
      id: "no-application",
      message: "No application record was linked. Verify the company and job title before sending.",
      sourceIds: [],
    });
  }
  const evidenceText = evidence.map((item) => item.text).join(" ");
  if (evidence.length === 0 || !/\d/.test(evidenceText)) {
    uncertainties.push({
      id: "no-measurable-outcome",
      message: "No measurable outcomes were detected. Only add numbers you can verify.",
      sourceIds: cite(experienceSection?.id, projectSection?.id),
    });
  }
  uncertainties.push({
    id: "company-motivation",
    message: "Company-specific motivation was not found in your records; a placeholder remains for you to complete.",
    sourceIds: [],
  });
  if (input.notes) {
    uncertainties.push({
      id: "untrusted-notes",
      message: "Reference notes were treated as untrusted text, never as verified facts.",
      sourceIds: cite(input.noteSourceId),
    });
  }

  const claimText = (id: string) => claims.find((claim) => claim.id === id)?.text ?? "";
  const evidenceTexts = claims
    .filter((claim) => claim.id.startsWith("evidence-"))
    .map((claim) => claim.text);

  const paragraphs: string[] = [
    ["Dear Hiring Manager,", TONE_OPENERS[input.tone], claimText("target-role")]
      .filter(Boolean)
      .join(" "),
    [claimText("background"), claimText("skills")].filter(Boolean).join(" "),
    evidenceTexts.join(" "),
    [claimText("role-emphasis"), claimText("recipient"), claimText("motivation"), claimText("signature"), TONE_CLOSINGS[input.tone]]
      .filter(Boolean)
      .join(" "),
  ];

  const selectedParagraphs =
    input.length === "SHORT"
      ? [paragraphs[0], paragraphs[1], paragraphs[3]]
      : input.length === "STANDARD"
        ? [paragraphs[0], paragraphs[1], paragraphs[2], paragraphs[3]]
        : paragraphs;

  const body = selectedParagraphs.filter(Boolean).join("\n\n").slice(0, 12000);
  const subject = truncate(
    `Application for ${roleTitle || "the advertised role"}${companyName ? ` — ${companyName}` : ""}`,
    255,
  );

  return coverLetterPayloadSchema.parse({
    subject,
    body,
    claims,
    uncertainties,
    sources,
  });
}
