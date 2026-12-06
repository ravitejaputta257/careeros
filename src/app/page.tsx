import Link from "next/link";
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  FileText,
  FolderKanban,
  LockKeyhole,
  MessagesSquare,
  Target,
} from "lucide-react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Reveal } from "@/components/ui/reveal";

const features = [
  {
    icon: FolderKanban,
    title: "Application tracker",
    description:
      "Keep every role, company, stage, source, contact, and follow-up in one structured pipeline.",
  },
  {
    icon: FileText,
    title: "Resume workspace",
    description:
      "Maintain tailored resume versions, structured sections, exports, and application attachments.",
  },
  {
    icon: MessagesSquare,
    title: "Interview preparation",
    description:
      "Practice curated questions, run timed mock sessions, and capture feedback that turns into action.",
  },
  {
    icon: Target,
    title: "DSA and roadmaps",
    description:
      "Track problems, revisions, weak topics, learning roadmaps, and daily preparation progress.",
  },
  {
    icon: CalendarDays,
    title: "Calendar and reminders",
    description:
      "Schedule interviews, follow-ups, revision sessions, and roadmap work without losing context.",
  },
  {
    icon: BarChart3,
    title: "Honest analytics",
    description:
      "Measure applications, response rates, interviews, offers, and what actually moves your search.",
  },
] as const;

const workflow = [
  {
    step: "01",
    title: "Define your target",
    description:
      "Set target roles, preferred locations, work modes, skills, and salary expectations.",
  },
  {
    step: "02",
    title: "Track every application",
    description:
      "Capture roles, sources, contacts, stages, notes, artifacts, and follow-up dates.",
  },
  {
    step: "03",
    title: "Prepare with intent",
    description:
      "Tailor resumes, draft cover letters, practice interviews, and revise DSA problems on schedule.",
  },
  {
    step: "04",
    title: "Review and improve",
    description:
      "Use analytics to see which sources, stages, and habits are producing real outcomes.",
  },
] as const;

export default function HomePage() {
  return (
    <div id="top" className="min-h-screen bg-background">
      <SiteHeader />

      <main id="main-content">
        <section className="relative overflow-hidden border-b border-border/70">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(99,102,241,0.12),transparent_55%)]" />
          <div className="container relative grid gap-12 py-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-28">
            <div className="max-w-2xl space-y-7">
              <Reveal>
                <Badge variant="outline">Built for focused job searches</Badge>
              </Reveal>
              <Reveal delay={0.05}>
                <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
                  Your job search, finally organized.
                </h1>
              </Reveal>
              <Reveal delay={0.1}>
                <p className="text-lg leading-8 text-muted-foreground">
                  CareerOS brings applications, resumes, interviews, DSA practice, roadmaps,
                  reminders, and analytics into one calm workspace — so you can spend less time
                  managing your search and more time moving it forward.
                </p>
              </Reveal>
              <Reveal delay={0.15}>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <Button asChild size="lg">
                    <Link href="/sign-up">Start your workspace</Link>
                  </Button>
                  <Button asChild size="lg" variant="outline">
                    <a href="#workflow">See how it works</a>
                  </Button>
                </div>
              </Reveal>
              <Reveal delay={0.2}>
                <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-2">
                    <CheckCircle2 aria-hidden="true" className="h-4 w-4 text-success" />
                    Structured application pipeline
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <CheckCircle2 aria-hidden="true" className="h-4 w-4 text-success" />
                    Tailored resume versions
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <CheckCircle2 aria-hidden="true" className="h-4 w-4 text-success" />
                    Interview and DSA preparation
                  </span>
                </div>
              </Reveal>
            </div>

            <Reveal delay={0.12} className="relative">
              <Card className="overflow-hidden shadow-raised">
                <CardHeader className="border-b border-border/70 bg-muted/30">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <CardTitle>Today</CardTitle>
                      <CardDescription>Example workspace · Wednesday, 25 November</CardDescription>
                    </div>
                    <Badge variant="secondary">Preview</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 pt-6">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-md border border-border/70 p-3">
                      <p className="text-xs text-muted-foreground">Active</p>
                      <p className="mt-1 text-xl font-semibold">12</p>
                    </div>
                    <div className="rounded-md border border-border/70 p-3">
                      <p className="text-xs text-muted-foreground">Interviews</p>
                      <p className="mt-1 text-xl font-semibold">2</p>
                    </div>
                    <div className="rounded-md border border-border/70 p-3">
                      <p className="text-xs text-muted-foreground">Due reviews</p>
                      <p className="mt-1 text-xl font-semibold">5</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {[
                      ["Follow up", "Cognizant GenC recruiter"],
                      ["Mock interview", "Frontend core set"],
                      ["DSA revision", "Two Sum — hash map"],
                    ].map(([label, detail]) => (
                      <div
                        key={label}
                        className="flex items-center justify-between gap-4 rounded-md border border-border/70 px-3 py-2.5"
                      >
                        <div>
                          <p className="text-sm font-medium">{label}</p>
                          <p className="text-xs text-muted-foreground">{detail}</p>
                        </div>
                        <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </Reveal>
          </div>
        </section>

        <section id="features" className="container py-20 lg:py-24">
          <div className="max-w-2xl space-y-4">
            <Reveal>
              <Badge variant="secondary">Core modules</Badge>
            </Reveal>
            <Reveal delay={0.05}>
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                One workspace for the whole search.
              </h2>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="text-base leading-7 text-muted-foreground">
                CareerOS is structured around the work job seekers actually do — not a generic
                task list with career-themed labels.
              </p>
            </Reveal>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Reveal key={feature.title} delay={index * 0.04}>
                  <Card className="h-full">
                    <CardHeader>
                      <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-md bg-accent text-accent-foreground">
                        <Icon aria-hidden="true" className="h-5 w-5" />
                      </span>
                      <CardTitle>{feature.title}</CardTitle>
                      <CardDescription>{feature.description}</CardDescription>
                    </CardHeader>
                  </Card>
                </Reveal>
              );
            })}
          </div>
        </section>

        <section id="workflow" className="border-y border-border/70 bg-muted/20">
          <div className="container py-20 lg:py-24">
            <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
              <div className="space-y-4">
                <Reveal>
                  <Badge variant="secondary">Workflow</Badge>
                </Reveal>
                <Reveal delay={0.05}>
                  <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                    From scattered effort to clear execution.
                  </h2>
                </Reveal>
                <Reveal delay={0.1}>
                  <p className="leading-7 text-muted-foreground">
                    The system keeps your plan, evidence, artifacts, and next actions connected —
                    without turning your job search into more admin work.
                  </p>
                </Reveal>
              </div>

              <ol className="space-y-3">
                {workflow.map((item, index) => (
                  <Reveal key={item.step} delay={index * 0.05}>
                    <li className="grid gap-4 rounded-lg border border-border/70 bg-card p-5 sm:grid-cols-[3rem_1fr]">
                      <span className="text-sm font-semibold text-primary">{item.step}</span>
                      <div className="space-y-1">
                        <h3 className="font-semibold">{item.title}</h3>
                        <p className="text-sm leading-6 text-muted-foreground">
                          {item.description}
                        </p>
                      </div>
                    </li>
                  </Reveal>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section id="privacy" className="container py-20 lg:py-24">
          <Reveal>
            <Card className="overflow-hidden border-primary/20 bg-gradient-to-br from-card via-card to-accent/40">
              <CardContent className="grid gap-8 p-8 sm:p-10 lg:grid-cols-[1fr_auto] lg:items-center">
                <div className="space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <LockKeyhole aria-hidden="true" className="h-5 w-5" />
                  </div>
                  <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                    Your career data stays under your control.
                  </h2>
                  <p className="max-w-2xl leading-7 text-muted-foreground">
                    CareerOS is designed with explicit consent, tenant scoping, audit trails,
                    export controls, and clear separation between your data and AI processing.
                  </p>
                </div>
                <Button asChild size="lg" variant="outline">
                  <a href="#features">Review the modules</a>
                </Button>
              </CardContent>
            </Card>
          </Reveal>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
