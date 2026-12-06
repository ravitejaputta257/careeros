import type { ResumeSectionTypeValue } from "@/features/resume/constants";
import { boolValue, dateRange, splitLines, splitList, textValue } from "@/features/resume/format";
import type {
  ResumeDocument,
  ResumeDocumentBlock,
  ResumeDocumentSection,
  ResumeSectionItem,
} from "@/features/resume/types";

type ResumeIdentity = {
  headline: string;
  location: string;
  email: string;
};

type DocumentInput = {
  id: string;
  name: string;
  templateKey: ResumeDocument["templateKey"];
  templateName: string;
  density: "comfortable" | "compact";
  identity: ResumeIdentity;
  sections: ResumeSectionItem[];
};

function itemsOf(content: ResumeSectionItem["content"]): Array<Record<string, unknown>> {
  return Array.isArray(content.items)
    ? (content.items as Array<Record<string, unknown>>)
    : [];
}

function genericBlocks(
  sectionId: string,
  type: ResumeSectionTypeValue,
  content: ResumeSectionItem["content"],
): ResumeDocumentBlock[] {
  return itemsOf(content).map((item, index) => {
    const titleKey =
      type === "AWARDS" || type === "CERTIFICATIONS"
        ? "name"
        : type === "PUBLICATIONS"
          ? "title"
          : type === "LANGUAGES"
            ? "language"
            : type === "LINKS"
              ? "label"
              : "name";
    const dateKey =
      type === "AWARDS" || type === "PUBLICATIONS" ? "date" : type === "CERTIFICATIONS" ? "issuedAt" : "";
    const url = textValue(item.url);

    return {
      id: `${sectionId}-${index}`,
      title: textValue(item[titleKey]) || textValue(item.company) || "Untitled",
      subtitle:
        textValue(item.issuer) ||
        textValue(item.venue) ||
        textValue(item.role) ||
        textValue(item.category) ||
        textValue(item.proficiency) ||
        undefined,
      meta: textValue(item.degree) || textValue(item.credentialId) || undefined,
      dateLabel: dateKey ? textValue(item[dateKey]) || undefined : undefined,
      detail: textValue(item.detail) || textValue(item.description) || undefined,
      tags: splitList(item.techStack).length ? splitList(item.techStack) : undefined,
      url: url || undefined,
    };
  });
}

function blocksFor(section: ResumeSectionItem): ResumeDocumentBlock[] {
  const { content, id, type } = section;

  if (type === "SUMMARY" || type === "CUSTOM") {
    const text = textValue(content.text);
    return text ? [{ id: `${id}-text`, title: "", detail: text }] : [];
  }

  if (type === "EXPERIENCE") {
    return itemsOf(content).map((item, index) => ({
      id: `${id}-${index}`,
      title: textValue(item.title) || "Role",
      subtitle: textValue(item.company) || "Company",
      meta: textValue(item.location) || undefined,
      dateLabel: dateRange(item.startDate, item.endDate, item.current),
      bullets: splitLines(item.bullets),
    }));
  }

  if (type === "EDUCATION") {
    return itemsOf(content).map((item, index) => ({
      id: `${id}-${index}`,
      title: textValue(item.institution) || "Institution",
      subtitle: [textValue(item.degree), textValue(item.fieldOfStudy)].filter(Boolean).join(" · ") || undefined,
      meta: textValue(item.grade) || undefined,
      dateLabel: dateRange(item.startDate, item.endDate, item.current),
      detail: textValue(item.description) || undefined,
    }));
  }

  if (type === "PROJECTS") {
    return itemsOf(content).map((item, index) => {
      const url = textValue(item.url) || textValue(item.repoUrl);
      return {
        id: `${id}-${index}`,
        title: textValue(item.name) || "Project",
        subtitle: textValue(item.role) || undefined,
        meta: textValue(item.role) || undefined,
        dateLabel: dateRange(item.startDate, item.endDate, false),
        detail: textValue(item.description) || undefined,
        bullets: splitLines(item.bullets),
        tags: splitList(item.techStack),
        url: url || undefined,
      };
    });
  }

  if (type === "SKILLS") {
    return itemsOf(content).map((item, index) => ({
      id: `${id}-${index}`,
      title: textValue(item.name) || "Skill",
      subtitle: textValue(item.category) || undefined,
      meta: textValue(item.level) || undefined,
    }));
  }

  return genericBlocks(id, type, content);
}

export function buildResumeDocument(input: DocumentInput): ResumeDocument {
  const sections: ResumeDocumentSection[] = input.sections
    .filter((section) => section.visible)
    .map((section) => ({
      id: section.id,
      type: section.type,
      title: section.title || section.typeLabel,
      blocks: blocksFor(section),
    }))
    .filter((section) => section.blocks.length > 0);

  const summary = input.sections.find((section) => section.type === "SUMMARY" && section.visible);
  const linksSection = input.sections.find((section) => section.type === "LINKS" && section.visible);

  return {
    id: input.id,
    name: input.name,
    headline: input.identity.headline,
    summary: summary ? textValue(summary.content.text) : "",
    location: input.identity.location,
    email: input.identity.email,
    links: itemsOf(linksSection?.content ?? {}).map((item) => ({
      label: textValue(item.label) || "Portfolio",
      url: textValue(item.url),
    })),
    templateKey: input.templateKey,
    templateName: input.templateName,
    density: input.density,
    sections,
  };
}

export function sectionSummary(section: ResumeSectionItem): string {
  if (section.type === "SUMMARY" || section.type === "CUSTOM") {
    return textValue(section.content.text);
  }
  return itemsOf(section.content)
    .map((item) =>
      [textValue(item.title), textValue(item.company), textValue(item.name)].filter(Boolean).join(" · "),
    )
    .filter(Boolean)
    .join(", ");
}

export function isSectionEmpty(section: ResumeSectionItem): boolean {
  return blocksFor(section).length === 0;
}

export function boolFromContent(value: unknown): boolean {
  return boolValue(value);
}
