"use client";

import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/form-field";

type CopyExportActionsProps = {
  coverLetterId: string;
  versionId: string;
  versionNumber: number;
  subject: string;
  body: string;
  reminder: string;
};

export function CopyExportActions({
  coverLetterId,
  versionId,
  versionNumber,
  subject,
  body,
  reminder,
}: CopyExportActionsProps) {
  const [verified, setVerified] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [copied, setCopied] = useState(false);

  async function copy() {
    if (!verified) return;
    try {
      await navigator.clipboard.writeText(`${subject}\n\n${body}`);
      setCopied(true);
      toast.success("Draft copied. Check the recipient details before sending.");
    } catch {
      toast.error("Clipboard access was blocked. Select the draft text and copy it manually.");
    }
  }

  async function download() {
    if (!verified) return;
    setExporting(true);
    try {
      const response = await fetch(`/api/cover-letters/${coverLetterId}/export`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ versionId }),
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        throw new Error(payload?.error?.message ?? "PDF export failed.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `cover-letter-v${versionNumber}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      toast.success("PDF exported from the saved version.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "PDF export failed.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <section className="space-y-3 rounded-lg border border-warning/30 bg-warning/10 p-4" aria-label="Verify before copying or exporting">
      <p className="text-sm font-medium text-foreground">{reminder}</p>
      <p className="text-xs text-foreground/80">
        Copy and export use saved version {versionNumber}. Save your edits first to include them.
      </p>
      <FormField label="I verified every claim and recipient detail" htmlFor="cover-letter-verified">
        <Checkbox
          id="cover-letter-verified"
          checked={verified}
          onChange={(event) => setVerified(event.target.checked)}
        />
      </FormField>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" disabled={!verified} onClick={copy}>
          {copied ? <Check aria-hidden="true" className="h-4 w-4" /> : <Copy aria-hidden="true" className="h-4 w-4" />}
          Copy draft
        </Button>
        <Button type="button" size="sm" variant="outline" disabled={!verified || exporting} onClick={download}>
          <Download aria-hidden="true" className="h-4 w-4" />
          {exporting ? "Preparing PDF…" : "Export PDF"}
        </Button>
      </div>
    </section>
  );
}
