import type { Metadata } from "next";
import Link from "next/link";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProfileOverview } from "@/features/profile/components/profile-overview";
import { requireUser } from "@/server/auth/session";
import { getProfileDetail } from "@/server/profile/profile-service";

export const metadata: Metadata = {
  title: "Profile",
  description: "Manage the reusable facts behind your career documents.",
};

export default async function ProfilePage() {
  const user = await requireUser();
  const profile = await getProfileDetail(user.id, user.timezone ?? "UTC");

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight">Profile</h1>
          <p className="text-muted-foreground">
            Keep your facts current once; use them everywhere in CareerOS.
          </p>
        </div>
        <Button asChild>
          <Link href="/profile/edit">
            <Pencil aria-hidden="true" className="h-4 w-4" />
            Edit profile
          </Link>
        </Button>
      </header>

      <ProfileOverview profile={profile} />
    </div>
  );
}
