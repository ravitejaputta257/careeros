import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ProfileBasicsForm } from "@/features/profile/components/profile-basics-form";
import {
  CertificationSection,
  EducationSection,
  ExperienceSection,
  LinkSection,
  ProjectSection,
  SkillSection,
} from "@/features/profile/components/profile-sections";
import type { ProfilePrivacyValue } from "@/features/profile/constants";
import type { ProfileFormValues } from "@/features/profile/schemas";
import { requireUser } from "@/server/auth/session";
import { getProfileDetail } from "@/server/profile/profile-service";

export const metadata: Metadata = {
  title: "Edit profile",
  description: "Update your profile facts and supporting history.",
};

export default async function EditProfilePage() {
  const user = await requireUser();
  const profile = await getProfileDetail(user.id, user.timezone ?? "UTC");

  const values: ProfileFormValues = {
    headline: profile.headline,
    summary: profile.summary,
    location: profile.location,
    website: profile.website,
    linkedinUrl: profile.linkedinUrl,
    githubUrl: profile.githubUrl,
    privacy: profile.privacy as ProfilePrivacyValue,
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link
        href="/profile"
        className="inline-flex items-center gap-2 rounded-md text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Back to profile
      </Link>

      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Edit profile</h1>
        <p className="text-muted-foreground">
          Update your facts once so future career documents stay consistent.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile basics</CardTitle>
          <CardDescription>
            Headline, summary, location, links, and visibility for your profile facts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileBasicsForm values={values} />
        </CardContent>
      </Card>

      <EducationSection items={profile.education} />
      <ExperienceSection items={profile.experiences} />
      <ProjectSection items={profile.projects} />
      <SkillSection items={profile.skills} />
      <CertificationSection items={profile.certifications} />
      <LinkSection items={profile.links} />
    </div>
  );
}
