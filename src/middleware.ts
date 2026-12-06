import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE_NAMES = [
  "__Secure-better-auth.session_token",
  "better-auth.session_token",
] as const;

/**
 * Fast path for the protected area: when no session cookie is present, redirect
 * before the page starts streaming. The protected layout still verifies the
 * session against the database, so this is an optimisation, not the sole guard.
 */
export function middleware(request: NextRequest) {
  const hasSessionCookie = SESSION_COOKIE_NAMES.some((name) => request.cookies.has(name));

  if (hasSessionCookie) {
    return NextResponse.next();
  }

  const signInUrl = request.nextUrl.clone();
  signInUrl.pathname = "/sign-in";
  signInUrl.search = "";

  return NextResponse.redirect(signInUrl);
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/applications/:path*",
    "/calendar/:path*",
    "/cover-letters/:path*",
    "/dsa/:path*",
    "/imports/:path*",
    "/interviews/:path*",
    "/notes/:path*",
    "/notifications/:path*",
    "/profile/:path*",
    "/resumes/:path*",
    "/roadmap/:path*",
    "/search/:path*",
    "/target-roles/:path*",
    "/analytics/:path*",
    "/admin/:path*",
  ],
};
