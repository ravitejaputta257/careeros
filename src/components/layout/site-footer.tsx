import { Compass } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/80 bg-muted/20">
      <div className="container flex flex-col gap-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Compass aria-hidden="true" className="h-4 w-4" />
          <span>CareerOS — a focused system for serious job searches.</span>
        </div>
        <nav aria-label="Footer navigation" className="flex gap-4">
          <a className="rounded-sm hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href="#features">
            Features
          </a>
          <a className="rounded-sm hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href="#workflow">
            Workflow
          </a>
          <a className="rounded-sm hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href="#privacy">
            Privacy
          </a>
        </nav>
      </div>
    </footer>
  );
}
