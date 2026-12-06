import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ProfileCompleteness } from "@/features/profile/components/profile-completeness";
import type { ProfileDetail } from "@/features/profile/types";

function DetailRow({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm">{value || "Not specified"}</dd>
    </div>
  );
}

function ExternalLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="rounded-md text-sm text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {label}
    </a>
  );
}

export function ProfileOverview({ profile }: { profile: ProfileDetail }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>{profile.headline || "Your professional headline"}</CardTitle>
            <CardDescription>{profile.privacyLabel} profile · Updated {profile.updatedLabel}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <p className="whitespace-pre-wrap text-sm text-muted-foreground">
              {profile.summary || "Add a short summary so future documents have a consistent starting point."}
            </p>

            <dl className="grid gap-4 sm:grid-cols-2">
              <DetailRow label="Location" value={profile.location} />
              <DetailRow label="Privacy" value={profile.privacyLabel} />
            </dl>

            <div className="flex flex-wrap gap-4 border-t border-border pt-4">
              {profile.website ? <ExternalLink href={profile.website} label="Website" /> : null}
              {profile.linkedinUrl ? <ExternalLink href={profile.linkedinUrl} label="LinkedIn" /> : null}
              {profile.githubUrl ? <ExternalLink href={profile.githubUrl} label="GitHub" /> : null}
              {!profile.website && !profile.linkedinUrl && !profile.githubUrl ? (
                <span className="text-sm text-muted-foreground">No profile links added yet.</span>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Education</CardTitle>
              <CardDescription>{profile.education.length} entries</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {profile.education.length === 0 ? (
                <p className="text-sm text-muted-foreground">No education entries yet.</p>
              ) : (
                profile.education.map((item) => (
                  <div key={item.id} className="border-b border-border pb-3 last:border-0 last:pb-0">
                    <p className="text-sm font-medium">{item.institution}</p>
                    <p className="text-xs text-muted-foreground">
                      {[item.degree, item.fieldOfStudy].filter(Boolean).join(" · ") || "Details not specified"}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Experience</CardTitle>
              <CardDescription>{profile.experiences.length} entries</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {profile.experiences.length === 0 ? (
                <p className="text-sm text-muted-foreground">No experience entries yet.</p>
              ) : (
                profile.experiences.map((item) => (
                  <div key={item.id} className="border-b border-border pb-3 last:border-0 last:pb-0">
                    <p className="text-sm font-medium">{item.title} at {item.company}</p>
                    <p className="text-xs text-muted-foreground">{item.startDateLabel} — {item.endDateLabel}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Projects</CardTitle>
              <CardDescription>{profile.projects.length} entries</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {profile.projects.length === 0 ? (
                <p className="text-sm text-muted-foreground">No projects yet.</p>
              ) : (
                profile.projects.map((item) => (
                  <div key={item.id} className="border-b border-border pb-3 last:border-0 last:pb-0">
                    <p className="text-sm font-medium">{item.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.techStack.length > 0 ? item.techStack.join(", ") : "Tech stack not specified"}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Skills</CardTitle>
              <CardDescription>{profile.skills.length} skills</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {profile.skills.length === 0 ? (
                <p className="text-sm text-muted-foreground">No skills yet.</p>
              ) : (
                profile.skills.map((item) => (
                  <span
                    key={item.skillId}
                    className="rounded-full border border-border bg-muted/40 px-3 py-1 text-xs font-medium"
                  >
                    {item.name}
                  </span>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Certifications</CardTitle>
              <CardDescription>{profile.certifications.length} credentials</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {profile.certifications.length === 0 ? (
                <p className="text-sm text-muted-foreground">No certifications yet.</p>
              ) : (
                profile.certifications.map((item) => (
                  <div key={item.id} className="border-b border-border pb-3 last:border-0 last:pb-0">
                    <p className="text-sm font-medium">{item.name}</p>
                    <p className="text-xs text-muted-foreground">{item.issuer ?? "Issuer not specified"}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Links</CardTitle>
              <CardDescription>{profile.links.length} custom links</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {profile.links.length === 0 ? (
                <p className="text-sm text-muted-foreground">No custom links yet.</p>
              ) : (
                profile.links.map((item) => (
                  <div key={item.id} className="border-b border-border pb-3 last:border-0 last:pb-0">
                    <ExternalLink href={item.url} label={item.label} />
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="space-y-6">
        <ProfileCompleteness items={profile.completion} />
        <Card>
          <CardHeader>
            <CardTitle>Created</CardTitle>
            <CardDescription>{profile.createdLabel}</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Profile facts stay in one place so future resume and cover-letter features can reuse them.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
