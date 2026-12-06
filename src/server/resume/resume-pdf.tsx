import {
  Document,
  Link,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import type { ResumeDocument as ResumeDocumentModel } from "@/features/resume/types";

const styles = StyleSheet.create({
  page: {
    padding: 36,
    fontFamily: "Helvetica",
    fontSize: 9.5,
    lineHeight: 1.35,
    color: "#111827",
    backgroundColor: "#FFFFFF",
  },
  compactPage: {
    padding: 28,
    fontFamily: "Helvetica",
    fontSize: 8.8,
    lineHeight: 1.25,
    color: "#111827",
    backgroundColor: "#FFFFFF",
  },
  header: {
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#334155",
    paddingBottom: 10,
  },
  name: {
    fontSize: 21,
    fontFamily: "Helvetica-Bold",
    color: "#111827",
  },
  compactName: {
    fontSize: 18,
    fontFamily: "Helvetica-Bold",
    color: "#111827",
  },
  headline: {
    marginTop: 3,
    fontSize: 11,
    color: "#3f46c9",
  },
  contact: {
    marginTop: 5,
    fontSize: 8.5,
    color: "#475569",
  },
  section: {
    marginBottom: 12,
  },
  sectionTitle: {
    marginBottom: 5,
    fontFamily: "Helvetica-Bold",
    fontSize: 10,
    color: "#1e293b",
    textTransform: "uppercase",
    borderBottomWidth: 0.5,
    borderBottomColor: "#cbd5e1",
    paddingBottom: 3,
  },
  summary: {
    fontSize: 9.5,
  },
  block: {
    marginBottom: 8,
  },
  blockHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  blockTitle: {
    fontFamily: "Helvetica-Bold",
    fontSize: 10,
    flexGrow: 1,
  },
  date: {
    fontSize: 8.5,
    color: "#475569",
  },
  subtitle: {
    marginTop: 1,
    fontSize: 9,
    color: "#334155",
  },
  meta: {
    marginTop: 1,
    fontSize: 8.5,
    color: "#64748b",
  },
  detail: {
    marginTop: 3,
    fontSize: 9,
  },
  bullet: {
    marginTop: 2,
    paddingLeft: 10,
    fontSize: 9,
  },
  tags: {
    marginTop: 3,
    fontSize: 8.5,
    color: "#475569",
  },
  link: {
    marginTop: 2,
    fontSize: 8.5,
    color: "#3f46c9",
    textDecoration: "underline",
  },
});

function safeUrl(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function ResumePdf({ model }: { model: ResumeDocumentModel }) {
  const compact = model.density === "compact";
  const pageStyle = compact ? styles.compactPage : styles.page;
  const nameStyle = compact ? styles.compactName : styles.name;
  const contact = [model.location, model.email, ...model.links.map((link) => link.label)]
    .filter(Boolean)
    .join("  ·  ");

  return (
    <Document title={model.name} author={model.email || "CareerOS"}>
      <Page size="A4" style={pageStyle}>
        <View style={styles.header}>
          <Text style={nameStyle}>{model.name}</Text>
          {model.headline ? <Text style={styles.headline}>{model.headline}</Text> : null}
          {contact ? <Text style={styles.contact}>{contact}</Text> : null}
        </View>

        {model.sections.map((section) => (
          <View key={section.id} style={styles.section} wrap={false}>
            <Text style={styles.sectionTitle}>{section.title}</Text>

            {section.blocks.map((block) => {
              const url = block.url ? safeUrl(block.url) : null;
              return (
                <View key={block.id} style={styles.block}>
                  {block.title ? (
                    <View style={styles.blockHeader}>
                      <Text style={styles.blockTitle}>{block.title}</Text>
                      {block.dateLabel ? <Text style={styles.date}>{block.dateLabel}</Text> : null}
                    </View>
                  ) : null}
                  {block.subtitle ? <Text style={styles.subtitle}>{block.subtitle}</Text> : null}
                  {block.meta ? <Text style={styles.meta}>{block.meta}</Text> : null}
                  {block.detail ? <Text style={styles.detail}>{block.detail}</Text> : null}
                  {block.bullets?.map((bullet, index) => (
                    <Text key={`${block.id}-bullet-${index}`} style={styles.bullet}>
                      • {bullet}
                    </Text>
                  ))}
                  {block.tags?.length ? (
                    <Text style={styles.tags}>{block.tags.join("  ·  ")}</Text>
                  ) : null}
                  {url ? (
                    <Link src={url} style={styles.link}>
                      {block.url}
                    </Link>
                  ) : null}
                </View>
              );
            })}
          </View>
        ))}
      </Page>
    </Document>
  );
}

export async function renderResumePdf(model: ResumeDocumentModel): Promise<Buffer> {
  return renderToBuffer(<ResumePdf model={model} />);
}
