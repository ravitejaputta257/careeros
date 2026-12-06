"use client";

import { createAuthClient } from "better-auth/react";
import { getClientEnv } from "@/lib/env";

export const authClient = createAuthClient({
  baseURL: getClientEnv().NEXT_PUBLIC_APP_URL,
});
