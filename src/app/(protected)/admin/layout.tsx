import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { requireAdminPage } from "@/server/admin/admin-access";
import { getAdminFlagContext, isAdminConsoleEnabled } from "@/server/admin/feature-flag-service";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireAdminPage();
  const context = await getAdminFlagContext(user.id);
  const enabled = await isAdminConsoleEnabled(context);

  if (!enabled && user.platformRole !== "SUPER_ADMIN") {
    redirect("/dashboard");
  }

  return <>{children}</>;
}
