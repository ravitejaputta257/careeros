"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function ExportPdfButton({
  resumeId,
  versionId,
  label = "Export PDF",
}: {
  resumeId: string;
  versionId: string;
  label?: string;
}) {
  const [pending, setPending] = useState(false);

  const handleExport = async () => {
    setPending(true);
    try {
      const response = await fetch(`/api/resumes/${resumeId}/versions/${versionId}/export`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ format: "PDF" }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        throw new Error(body?.error?.message ?? "PDF export failed.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const disposition = response.headers.get("content-disposition") ?? "";
      const fileName = disposition.match(/filename="([^"]+)"/)?.[1] ?? "resume.pdf";
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      toast.success("PDF exported.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "PDF export failed.");
    } finally {
      setPending(false);
    }
  };

  return (
    <Button type="button" size="sm" onClick={handleExport} disabled={pending}>
      <Download aria-hidden="true" className="h-4 w-4" />
      {pending ? "Preparing PDF..." : label}
    </Button>
  );
}
