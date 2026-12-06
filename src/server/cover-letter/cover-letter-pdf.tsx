import { Document, Page, StyleSheet, Text, renderToBuffer } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: {
    padding: 48,
    fontFamily: "Helvetica",
    fontSize: 11,
    lineHeight: 1.5,
    color: "#111827",
    backgroundColor: "#FFFFFF",
  },
  subject: {
    fontFamily: "Helvetica-Bold",
    fontSize: 11,
    marginBottom: 20,
  },
  paragraph: {
    marginBottom: 12,
  },
});

export type CoverLetterPdfModel = {
  title: string;
  subject: string;
  body: string;
};

function CoverLetterPdf({ model }: { model: CoverLetterPdfModel }) {
  return (
    <Document title={model.title} author="CareerOS">
      <Page size="A4" style={styles.page}>
        {model.subject ? <Text style={styles.subject}>{model.subject}</Text> : null}
        {model.body
          .split(/\n{2,}/)
          .map((paragraph) => paragraph.trim())
          .filter(Boolean)
          .map((paragraph, index) => (
            <Text key={index} style={styles.paragraph}>
              {paragraph}
            </Text>
          ))}
      </Page>
    </Document>
  );
}

export async function renderCoverLetterPdf(model: CoverLetterPdfModel): Promise<Buffer> {
  return renderToBuffer(<CoverLetterPdf model={model} />);
}
