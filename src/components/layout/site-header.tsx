import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-background/85 backdrop-blur">
      <div className="container flex h-16 items-center justify-between gap-4">
        <a href="#top" className="flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Compass aria-hidden="true" className="h-5 w-5" />
          </span>
          <span className="text-sm font-semibold tracking-tight">CareerOS</span>
        </a>

        <nav aria-label="Primary navigation" className="hidden items-center gap-1 sm:flex">
          <Button asChild variant="ghost" size="sm">
            <a href="#features">Features</a>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <a href="#workflow">Workflow</a>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <a href="#privacy">Privacy</a>
          </Button>
        </nav>

        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href="/sign-in">Sign in</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/sign-up">Get started</Link>
          </Button>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
