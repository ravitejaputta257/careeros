import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/lib/auth";

export const getAuthSession = cache(async () => {
  const requestHeaders = new Headers(await headers());
  return auth.api.getSession({ headers: requestHeaders });
});

export type AuthSession = NonNullable<Awaited<ReturnType<typeof getAuthSession>>>;
export type AuthUser = AuthSession["user"];

export async function requireUser(): Promise<AuthUser> {
  const session = await getAuthSession();

  if (!session?.user) {
    redirect("/sign-in");
  }

  return session.user;
}
