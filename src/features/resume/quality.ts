import { RESUME_QUALITY_LIMITS } from "@/features/resume/constants";
import { splitLines } from "@/features/resume/format";
import type { QualityFinding, ResumeDocument, ResumeSectionItem } from "@/features/resume/types";

const WEAK_OPENINGS = /^(responsible for|helped|worked on|assisted with|participated in)\b/i;
const UNSUPPORTED_CLAIMS = /\b(guaranteed|world-class|best-in-class|industry-leading|100%)\b/i;

export function checkResumeQuality(
  document: ResumeDocument,
  sections: ResumeSectionItem[],
): QualityFinding[] {
  const findings: QualityFinding[] = [];
  const visible = sections.filter((section) => section.visible);

  if (visible.length === 0) {
    findings.push({
      id: "no-visible-sections",
      severity: "warning",
      message: "Add at least one visible section before exporting.",
    });
  }

  if (document.summary.length < RESUME_QUALITY_LIMITS.minSummaryCharacters) {
    findings.push({
      id: "summary-too-short",
      severity: "info",
      message: `A summary of at least ${RESUME_QUALITY_LIMITS.minSummaryCharacters} characters gives reviewers more context.`,
    });
  }

  if (!visible.some((section) => section.type === "EXPERIENCE")) {
    findings.push({
      id: "no-experience",
      severity: "info",
      message: "Add an experience section if you have relevant roles or volunteer work.",
    });
  }

  if (document.links.length === 0) {
    findings.push({
      id: "no-links",
      severity: "info",
      message: "Add a portfolio, LinkedIn, or GitHub link so reviewers can verify your work.",
    });
  }

  for (const section of visible) {
    const items = Array.isArray(section.content.items)
      ? (section.content.items as Array<Record<string, unknown>>)
      : [];

    if (items.length > RESUME_QUALITY_LIMITS.maxItemsPerSection) {
      findings.push({
        id: `${section.id}-too-long`,
        severity: "info",
        sectionId: section.id,
        message: `${section.typeLabel} has ${items.length} entries; consider keeping the strongest ${RESUME_QUALITY_LIMITS.maxItemsPerSection}.`,
      });
    }

    for (const item of items) {
      const bullets = splitLines(item.bullets);
      if (bullets.length > RESUME_QUALITY_LIMITS.maxBulletsPerItem) {
        findings.push({
          id: `${section.id}-bullets-long`,
          severity: "info",
          sectionId: section.id,
          message: `One entry in ${section.typeLabel} has more than ${RESUME_QUALITY_LIMITS.maxBulletsPerItem} bullets.`,
        });
      }

      const text = typeof item.description === "string" ? item.description : "";
      const allBullets = [...bullets, ...(text ? [text] : [])];

      if (
        (section.type === "EXPERIENCE" || section.type === "PROJECTS") &&
        !item.startDate &&
        !item.issuedAt &&
        !item.date
      ) {
        findings.push({
          id: `${section.id}-missing-date`,
          severity: "warning",
          sectionId: section.id,
          message: `An entry in ${section.typeLabel} is missing dates.`,
        });
      }

      for (const bullet of allBullets) {
        if (bullet.length < RESUME_QUALITY_LIMITS.minBulletCharacters) {
          findings.push({
            id: `${section.id}-short-bullet`,
            severity: "info",
            sectionId: section.id,
            message: `Short bullets read weakly. Aim for at least ${RESUME_QUALITY_LIMITS.minBulletCharacters} characters.`,
          });
          break;
        }
      }

      if (allBullets.some((bullet) => WEAK_OPENINGS.test(bullet))) {
        findings.push({
          id: `${section.id}-weak-bullet`,
          severity: "warning",
          sectionId: section.id,
          message: `Replace weak openings in ${section.typeLabel} with action verbs and outcomes.`,
        });
      }

      if (allBullets.some((bullet) => UNSUPPORTED_CLAIMS.test(bullet))) {
        findings.push({
          id: `${section.id}-unsupported-claim`,
          severity: "warning",
          sectionId: section.id,
          message: `Unsupported claims in ${section.typeLabel} should be backed by evidence or removed.`,
        });
      }
    }
  }

  return dedupeFindings(findings);
}

function dedupeFindings(findings: QualityFinding[]): QualityFinding[] {
  const seen = new Set<string>();
  return findings.filter((finding) => {
    if (seen.has(finding.id)) return false;
    seen.add(finding.id);
    return true;
  });
}
