import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppProviders } from "@/components/providers/app-providers";
import { getClientEnv } from "@/lib/env";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "CareerOS — Your job search, organized",
    template: "%s | CareerOS",
  },
  description:
    "Track applications, tailor resumes, prepare for interviews, practice DSA, and measure your job-search progress in one focused workspace.",
  applicationName: "CareerOS",
  metadataBase: new URL(getClientEnv().NEXT_PUBLIC_APP_URL),
  openGraph: {
    title: "CareerOS — Your job search, organized",
    description:
      "A focused system for applications, resumes, interviews, DSA practice, roadmaps, and analytics.",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        >
          Skip to content
        </a>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
