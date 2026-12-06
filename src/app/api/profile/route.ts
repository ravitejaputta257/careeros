import type { NextRequest } from "next/server";
import {
  handleProfileGet,
  handleProfilePatch,
} from "@/server/profile/profile-section-routes";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleProfileGet(request);
}

export async function PATCH(request: NextRequest) {
  return handleProfilePatch(request);
}
