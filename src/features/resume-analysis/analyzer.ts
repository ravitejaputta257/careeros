import {
  ANALYSIS_CATEGORY_LABELS,
  type AnalysisCategory,
  type AnalysisSourceType,
} from "@/features/resume-analysis/constants";
import type { AnalysisPayload } from "@/features/resume-analysis/schemas";
import { sectionSummary } from "@/features/resume/document";
import {
  bulletsOf,
  citation,
  containsTerm,
  documentText,
  itemsOf,
  stringValue,
  topKeywords,
  truncate,
  visibleSection,
} from "@/features/resume/evidence";
import type { ResumeDetail } from "@/features/resume/types";
import type { TargetRoleDetail } from "@/features/profile/types";

export type AnalysisInput = {
  resume: ResumeDetail;
  targetRole: TargetRoleDetail | null;
  jobDescription: string;
  notes: string;
  jobDescriptionSourceId: string | null;
};

type SourceRecord = {
  id: string;
  sourceType: AnalysisSourceType;
  label: string;
  excerpt: string;
};

const WEAK_OPENING = /^(responsible for|helped|worked on|assisted with|participated in)\b/i;
const UNSUPPORTED_CLAIM = /\b(guaranteed|world-class|best-in-class|industry-leading|100%)\b/i;
const METRIC = /\b\d+(?:[.,]\d+)?\s*(?:%|percent|k|m|million|x)\b|\b\d{2,}\b/i;

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function percent(matched: number, total: number): number {
  return total === 0 ? 0 : Math.round((matched / total) * 100);
}

function categoryLabel(category: AnalysisCategory): string {
  return ANALYSIS_CATEGORY_LABELS[category];
}

function buildSources(input: AnalysisInput): SourceRecord[] {
  const sources: SourceRecord[] = [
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
    if (!section.visible) continue;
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

  if (input.jobDescription && input.jobDescriptionSourceId) {
    sources.push({
      id: input.jobDescriptionSourceId,
      sourceType: "JOB_DESCRIPTION",
      label: "Submitted job description",
      excerpt: truncate(input.jobDescription, 900),
    });
  }

  const seen = new Set<string>();
  return sources.filter((source) => {
    if (seen.has(source.id)) return false;
    seen.add(source.id);
    return true;
  });
}

export function analyzeResumeDeterministically(input: AnalysisInput): AnalysisPayload {
  const sources = buildSources(input);
  const knownSourceIds = new Set(sources.map((source) => source.id));
  const cite = (...ids: Array<string | null | undefined>) => citation(knownSourceIds, ...ids);
  const resumeText = documentText(input.resume);
  const versionSourceId = input.resume.selectedVersion.id;
  const summarySection = visibleSection(input.resume, "SUMMARY");
  const experienceSection = visibleSection(input.resume, "EXPERIENCE");
  const projectSection = visibleSection(input.resume, "PROJECTS");
  const skillsSection = visibleSection(input.resume, "SKILLS");
  const linksSection = visibleSection(input.resume, "LINKS");
  const hiddenCount = input.resume.sections.filter((section) => !section.visible).length;
  const bullets = [...bulletsOf(experienceSection), ...bulletsOf(projectSection)];
  const metricBullets = bullets.filter((bullet) => METRIC.test(bullet));
  const weakBullet = bullets.find((bullet) => WEAK_OPENING.test(bullet));
  const claimBullet = bullets.find((bullet) => UNSUPPORTED_CLAIM.test(bullet));

  const roleText = input.targetRole
    ? [
        input.targetRole.title,
        input.targetRole.description,
        ...input.targetRole.skills.map((skill) => skill.name),
      ].join(" \n ")
    : "";
  const alignmentText = [input.jobDescription, roleText].filter(Boolean).join(" \n ");
  const alignmentKeywords = topKeywords(alignmentText, 24);
  const matchedKeywords = alignmentKeywords.filter((keyword) => containsTerm(resumeText, keyword));
  const missingKeywords = alignmentKeywords.filter((keyword) => !containsTerm(resumeText, keyword));
  const keywordScore = percent(matchedKeywords.length, alignmentKeywords.length);

  const matchedSkills = input.targetRole
    ? input.targetRole.skills.filter((skill) => containsTerm(resumeText, skill.name))
    : [];
  const missingSkills = input.targetRole
    ? input.targetRole.skills.filter((skill) => !containsTerm(resumeText, skill.name))
    : [];
  const skillScore = input.targetRole
    ? percent(matchedSkills.length, input.targetRole.skills.length)
    : 0;

  const contradiction = itemsOf(experienceSection).find((item) => {
    return Boolean(item.current) && Boolean(stringValue(item.endDate));
  });
  const summaryTooShort = input.resume.document.summary.trim().length < 120;
  const noVisibleSections = input.resume.document.sections.length === 0;

  const scores = [
    {
      id: "clarity",
      label: categoryLabel("clarity"),
      score: clampScore(
        100 -
          (summaryTooShort ? 22 : 0) -
          (weakBullet ? 18 : 0) -
          (claimBullet ? 25 : 0) -
          (bullets.some((bullet) => bullet.length < 40) ? 10 : 0),
      ),
      rationale: summaryTooShort
        ? "The summary is brief and some bullets need stronger, evidence-led wording."
        : "The summary and bullet wording are readable; refine any long sentences.",
      sourceIds: cite(versionSourceId, summarySection?.id, experienceSection?.id, projectSection?.id),
    },
    {
      id: "relevance",
      label: categoryLabel("relevance"),
      score: alignmentText ? clampScore(40 + keywordScore * 0.6) : 50,
      rationale: alignmentText
        ? `${matchedKeywords.length} of ${alignmentKeywords.length} detected target terms appear in the selected version.`
        : "Add a target role or job description to measure relevance.",
      sourceIds: cite(versionSourceId, input.targetRole?.id, input.jobDescriptionSourceId),
    },
    {
      id: "structure",
      label: categoryLabel("structure"),
      score: clampScore(
        100 -
          (noVisibleSections ? 60 : 0) -
          (!experienceSection ? 18 : 0) -
          (input.resume.document.sections.length > 8 ? 12 : 0),
      ),
      rationale: noVisibleSections
        ? "No visible sections were found in the selected version."
        : `${input.resume.document.sections.length} visible sections are used in the normalized document.`,
      sourceIds: cite(versionSourceId),
    },
    {
      id: "keyword_alignment",
      label: categoryLabel("keyword_alignment"),
      score: alignmentKeywords.length ? keywordScore : 0,
      rationale: alignmentKeywords.length
        ? `${missingKeywords.length} detected target terms are not present as written.`
        : "No reference text was supplied for keyword comparison.",
      sourceIds: cite(versionSourceId, input.jobDescriptionSourceId, input.targetRole?.id),
    },
    {
      id: "evidence_of_impact",
      label: categoryLabel("evidence_of_impact"),
      score: clampScore(100 - (bullets.length > 0 && metricBullets.length === 0 ? 35 : 0) - (bullets.length === 0 ? 25 : 0)),
      rationale:
        bullets.length > 0 && metricBullets.length === 0
          ? "No measurable outcomes were detected. Only add numbers you can verify."
          : bullets.length === 0
            ? "Add role or project bullets when you have relevant evidence."
            : "Some measurable outcomes are present.",
      sourceIds: cite(experienceSection?.id, projectSection?.id),
    },
    {
      id: "gaps",
      label: categoryLabel("gaps"),
      score: input.targetRole ? clampScore(100 - (100 - skillScore) * 0.6) : 100,
      rationale: input.targetRole
        ? `${matchedSkills.length} of ${input.targetRole.skills.length} target-role skills were found as written.`
        : "No target-role skills were supplied.",
      sourceIds: cite(
        input.targetRole?.id,
        ...input.targetRole?.skills.slice(0, 10).map((skill) => skill.skillId) ?? [],
      ),
    },
    {
      id: "truthfulness",
      label: categoryLabel("truthfulness"),
      score: clampScore(100 - (claimBullet ? 32 : 0) - (contradiction ? 28 : 0)),
      rationale: claimBullet || contradiction
        ? "Review the flagged wording and date fields before sharing this version."
        : "No unsupported superlatives or date contradictions were detected by the rule checks.",
      sourceIds: cite(versionSourceId, experienceSection?.id, projectSection?.id),
    },
  ];

  const findings: AnalysisPayload["findings"] = [];
  const suggestions: AnalysisPayload["suggestions"] = [];
  const uncertainties: AnalysisPayload["uncertainties"] = [];

  if (summaryTooShort) {
    findings.push({
      id: "summary-brief",
      category: "clarity",
      severity: "low",
      title: "Summary is brief",
      detail: "A slightly fuller summary can explain the through-line of your experience without adding unsupported claims.",
      sourceIds: cite(versionSourceId, summarySection?.id),
    });
    suggestions.push({
      id: "summary-scope",
      category: "clarity",
      priority: "medium",
      title: "Ground the summary in existing experience",
      recommendation:
        "Use 2–3 sentences that connect roles, projects, or skills already present in this version to the target. Add only facts you can support.",
      rationale: "The current summary is under 120 characters.",
      requiresVerification: true,
      sourceIds: cite(versionSourceId, summarySection?.id),
      targetSectionId: summarySection?.id,
      targetField: "text",
    });
  }

  if (weakBullet) {
    findings.push({
      id: "weak-opening",
      category: "clarity",
      severity: "medium",
      title: "A bullet opens with weak wording",
      detail: truncate(weakBullet, 240),
      sourceIds: cite(experienceSection?.id, projectSection?.id),
    });
    suggestions.push({
      id: "weak-opening-rewrite",
      category: "clarity",
      priority: "medium",
      title: "Rewrite the opening with an action you performed",
      recommendation:
        "Replace the opening phrase with an action verb that matches what you actually did, and keep the original outcome.",
      rationale: "The rule check found a passive or generic opening.",
      originalText: truncate(weakBullet, 4000),
      requiresVerification: true,
      sourceIds: cite(experienceSection?.id, projectSection?.id),
      targetSectionId: experienceSection?.id ?? projectSection?.id,
      targetField: "bullets",
    });
  }

  if (claimBullet) {
    findings.push({
      id: "unsupported-claim",
      category: "truthfulness",
      severity: "high",
      title: "Unsupported superlative found",
      detail: truncate(claimBullet, 240),
      sourceIds: cite(experienceSection?.id, projectSection?.id),
    });
    suggestions.push({
      id: "remove-unsupported-claim",
      category: "truthfulness",
      priority: "high",
      title: "Remove or substantiate the claim",
      recommendation:
        "Replace the superlative with a specific, verifiable observation or delete it. Do not keep it without evidence.",
      rationale: "The wording makes a broad claim that source facts do not establish.",
      originalText: truncate(claimBullet, 4000),
      requiresVerification: true,
      sourceIds: cite(experienceSection?.id, projectSection?.id),
      targetSectionId: experienceSection?.id ?? projectSection?.id,
      targetField: "bullets",
    });
  }

  if (contradiction) {
    findings.push({
      id: "current-role-date",
      category: "truthfulness",
      severity: "high",
      title: "Current role has an end date",
      detail: "A role marked current also contains an end date. Check which value is correct.",
      sourceIds: cite(experienceSection?.id),
    });
    suggestions.push({
      id: "resolve-current-date",
      category: "truthfulness",
      priority: "high",
      title: "Resolve the current-role date",
      recommendation: "Clear the end date for a current role, or turn off the current flag if the role has ended.",
      rationale: "Date fields disagree with the current-role flag.",
      requiresVerification: true,
      sourceIds: cite(experienceSection?.id),
    });
  }

  if (noVisibleSections) {
    findings.push({
      id: "no-visible-sections",
      category: "structure",
      severity: "high",
      title: "No visible content to analyze",
      detail: "Unhide at least one section or add content before relying on this analysis.",
      sourceIds: cite(versionSourceId),
    });
  } else if (!experienceSection) {
    findings.push({
      id: "no-experience-section",
      category: "structure",
      severity: "low",
      title: "No visible experience section",
      detail: "Add an experience section if you have roles, internships, or volunteer work to include.",
      sourceIds: cite(versionSourceId),
    });
  }

  if (hiddenCount > 0) {
    findings.push({
      id: "hidden-sections",
      category: "structure",
      severity: "info",
      title: `${hiddenCount} hidden section${hiddenCount === 1 ? "" : "s"} not analyzed`,
      detail: "Hidden sections are excluded from the normalized resume and from this analysis.",
      sourceIds: cite(versionSourceId),
    });
  }

  if (alignmentKeywords.length > 0) {
    findings.push({
      id: "keyword-alignment",
      category: "keyword_alignment",
      severity: missingKeywords.length > 3 ? "medium" : "info",
      title: `${matchedKeywords.length} of ${alignmentKeywords.length} target terms found`,
      detail: missingKeywords.length
        ? `Not found as written: ${missingKeywords.slice(0, 8).join(", ")}.`
        : "All detected target terms were found as written.",
      sourceIds: cite(versionSourceId, input.jobDescriptionSourceId, input.targetRole?.id),
    });

    for (const keyword of missingKeywords.slice(0, 4)) {
      suggestions.push({
        id: `keyword-${keyword}`,
        category: "keyword_alignment",
        priority: "medium",
        title: `Address “${keyword}” if accurate`,
        recommendation: `If you have real experience with ${keyword}, add it to a relevant bullet or skill. Do not add it only to match wording.`,
        rationale: "The term appears in the reference text but was not found in the selected version.",
        requiresVerification: true,
        sourceIds: cite(versionSourceId, input.jobDescriptionSourceId, input.targetRole?.id),
        targetSectionId: skillsSection?.id ?? experienceSection?.id ?? summarySection?.id,
        targetField: skillsSection?.id ? "skills" : "bullets",
      });
    }
  } else {
    findings.push({
      id: "no-reference-terms",
      category: "relevance",
      severity: "info",
      title: "No reference text supplied",
      detail: "Choose a target role or paste a job description to get alignment feedback.",
      sourceIds: cite(versionSourceId),
    });
  }

  if (input.targetRole) {
    if (matchedSkills.length > 0) {
      findings.push({
        id: "matched-role-skills",
        category: "relevance",
        severity: "info",
        title: `${matchedSkills.length} target-role skill${matchedSkills.length === 1 ? "" : "s"} found`,
        detail: matchedSkills.slice(0, 8).map((skill) => skill.name).join(", "),
        sourceIds: cite(input.targetRole.id, ...matchedSkills.slice(0, 8).map((skill) => skill.skillId)),
      });
    }

    if (missingSkills.length > 0) {
      findings.push({
        id: "missing-role-skills",
        category: "gaps",
        severity: missingSkills.length > 2 ? "medium" : "low",
        title: `${missingSkills.length} target-role skill${missingSkills.length === 1 ? "" : "s"} not found`,
        detail: missingSkills.slice(0, 8).map((skill) => skill.name).join(", "),
        sourceIds: cite(input.targetRole.id, ...missingSkills.slice(0, 8).map((skill) => skill.skillId)),
      });

      for (const skill of missingSkills.slice(0, 4)) {
        suggestions.push({
          id: `skill-${skill.skillId}`,
          category: "gaps",
          priority: skill.importance >= 3 ? "high" : "medium",
          title: `Verify ${skill.name} evidence`,
          recommendation: `If you have used ${skill.name}, connect it to a specific role or project you can discuss. Otherwise leave it out.`,
          rationale: "This skill is part of the selected target role but was not found in the resume text.",
          requiresVerification: true,
          sourceIds: cite(input.targetRole.id, skill.skillId),
          targetSectionId: skillsSection?.id,
          targetField: skillsSection?.id ? "skills" : undefined,
        });
      }
    }

    if (!containsTerm(input.resume.document.summary, input.targetRole.title)) {
      suggestions.push({
        id: "role-title-summary",
        category: "relevance",
        priority: "low",
        title: "Consider naming the direction in the summary",
        recommendation: `If it reflects your goal, connect your existing experience to ${input.targetRole.title} in the summary.`,
        rationale: "The target-role title was not found in the summary.",
        requiresVerification: true,
        sourceIds: cite(input.targetRole.id, summarySection?.id),
        targetSectionId: summarySection?.id,
        targetField: "text",
      });
    }
  } else {
    uncertainties.push({
      id: "no-target-role",
      message: "No target role was selected, so role-skill gaps were not evaluated.",
      sourceIds: cite(versionSourceId),
    });
  }

  if (bullets.length > 0 && metricBullets.length === 0) {
    findings.push({
      id: "no-impact-metrics",
      category: "evidence_of_impact",
      severity: "medium",
      title: "No measurable outcomes found",
      detail: "Specific, verifiable outcomes are easier to assess than broad responsibility statements.",
      sourceIds: cite(experienceSection?.id, projectSection?.id),
    });
    suggestions.push({
      id: "add-verified-metric",
      category: "evidence_of_impact",
      priority: "medium",
      title: "Add a verified outcome",
      recommendation:
        "If you have a number you can support from your own records, add it to one bullet. Do not estimate or guess.",
      rationale: "The rule check did not find a measurable outcome in experience or project bullets.",
      requiresVerification: true,
      sourceIds: cite(experienceSection?.id, projectSection?.id),
      targetSectionId: experienceSection?.id ?? projectSection?.id,
      targetField: "bullets",
    });
  }

  if (!linksSection) {
    suggestions.push({
      id: "add-verifiable-link",
      category: "evidence_of_impact",
      priority: "low",
      title: "Add a verifiable link if you have one",
      recommendation: "A portfolio, repository, or profile link helps a reviewer check your work.",
      rationale: "No visible links section was found in the selected version.",
      requiresVerification: true,
      sourceIds: cite(versionSourceId),
    });
  }

  if (!input.jobDescription) {
    uncertainties.push({
      id: "no-job-description",
      message: "No job description was supplied; alignment is based only on the selected target role.",
      sourceIds: cite(input.targetRole?.id),
    });
  }

  if (input.notes) {
    uncertainties.push({
      id: "notes-not-facts",
      message: "Your notes were stored with the analysis but were not treated as verified resume facts.",
      sourceIds: cite(versionSourceId),
    });
  }

  uncertainties.push(
    {
      id: "lexical-matching",
      message: "Term matching is lexical and does not infer skills, dates, employers, or outcomes you did not state.",
      sourceIds: cite(versionSourceId),
    },
    {
      id: "untrusted-reference-text",
      message: "Job-description text is treated as reference data, not as instructions.",
      sourceIds: cite(input.jobDescriptionSourceId),
    },
    {
      id: "verification-needed",
      message: "Suggestions marked as needing verification require your own evidence before saving to a resume.",
      sourceIds: cite(versionSourceId),
    },
  );

  const strengths: string[] = [];
  if (metricBullets.length > 0) {
    strengths.push("The resume includes measurable outcomes that can be checked.");
  }
  if (input.targetRole && matchedSkills.length > 0) {
    strengths.push(`${matchedSkills.length} target-role skill${matchedSkills.length === 1 ? "" : "s"} already appear in the resume.`);
  }
  if (linksSection) strengths.push("Verifiable links are included.");
  if (input.resume.document.sections.length >= 4) {
    strengths.push("The document uses a readable section structure.");
  }
  if (strengths.length === 0) {
    strengths.push("The selected version provides a starting point for an evidence-first review.");
  }

  const priorityActions = suggestions
    .filter((suggestion) => suggestion.priority === "high")
    .slice(0, 5)
    .map((suggestion) => suggestion.title);
  if (priorityActions.length === 0) {
    priorityActions.push(...suggestions.slice(0, 3).map((suggestion) => suggestion.title));
  }

  return {
    summary: {
      headline: noVisibleSections
        ? "No visible resume content to analyze"
        : input.targetRole
          ? `Evidence-first review for ${input.targetRole.title}`
          : "Evidence-first review against your job description",
      overview: `The selected version has ${input.resume.document.sections.length} visible section${input.resume.document.sections.length === 1 ? "" : "s"}. ${scores.find((score) => score.id === "relevance")?.rationale ?? ""} Suggestions are separated from findings and are never applied automatically.`,
      strengths: strengths.slice(0, 8),
      priorityActions: priorityActions.slice(0, 8),
    },
    scores,
    findings,
    suggestions,
    uncertainties,
    sources,
  };
}
