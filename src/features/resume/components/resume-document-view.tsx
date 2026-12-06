import type { ResumeDocument } from "@/features/resume/types";

function safeUrl(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function ResumeDocumentView({ document }: { document: ResumeDocument }) {
  const compact = document.density === "compact";

  return (
    <article
      id="resume-document"
      className={`mx-auto max-w-[820px] bg-white text-slate-900 shadow-subtle print:max-w-none print:shadow-none ${
        compact ? "p-8 print:p-0" : "p-10 print:p-0"
      }`}
    >
      <header className="mb-6 border-b border-slate-300 pb-4">
        <h2 className={`font-bold tracking-tight ${compact ? "text-2xl" : "text-3xl"}`}>
          {document.name}
        </h2>
        {document.headline ? (
          <p className="mt-1 text-sm font-medium text-indigo-700">{document.headline}</p>
        ) : null}
        <p className="mt-2 text-xs text-slate-600">
          {[document.location, document.email, ...document.links.map((link) => link.label)]
            .filter(Boolean)
            .join("  ·  ")}
        </p>
      </header>

      {document.sections.length === 0 ? (
        <p className="py-12 text-center text-sm text-slate-500">
          Add visible sections to build your resume.
        </p>
      ) : (
        <div className={compact ? "space-y-5" : "space-y-7"}>
          {document.sections.map((section) => (
            <section key={section.id} className="break-inside-avoid">
              <h3 className="mb-2 border-b border-slate-200 pb-1 text-xs font-bold uppercase tracking-wide text-slate-700">
                {section.title}
              </h3>
              {section.blocks.map((block) => {
                const url = block.url ? safeUrl(block.url) : null;
                return (
                  <div key={block.id} className="mb-3 last:mb-0">
                    {block.title ? (
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <p className="text-sm font-semibold">{block.title}</p>
                        {block.dateLabel ? (
                          <p className="text-xs text-slate-500">{block.dateLabel}</p>
                        ) : null}
                      </div>
                    ) : null}
                    {block.subtitle ? (
                      <p className="text-sm text-slate-700">{block.subtitle}</p>
                    ) : null}
                    {block.meta ? <p className="text-xs text-slate-500">{block.meta}</p> : null}
                    {block.detail ? (
                      <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">{block.detail}</p>
                    ) : null}
                    {block.bullets && block.bullets.length > 0 ? (
                      <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm leading-relaxed">
                        {block.bullets.map((bullet, index) => (
                          <li key={`${block.id}-${index}`}>{bullet}</li>
                        ))}
                      </ul>
                    ) : null}
                    {block.tags && block.tags.length > 0 ? (
                      <p className="mt-1 text-xs text-slate-600">{block.tags.join("  ·  ")}</p>
                    ) : null}
                    {url ? (
                      <a
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-block break-all text-xs text-indigo-700 underline"
                      >
                        {block.url}
                      </a>
                    ) : null}
                  </div>
                );
              })}
            </section>
          ))}
        </div>
      )}
    </article>
  );
}
