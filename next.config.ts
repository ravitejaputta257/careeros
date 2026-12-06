import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  outputFileTracingRoot: process.cwd(),
  // CareerOS routes are authenticated and dynamically rendered. Keep all
  // metadata in the initial <head> so crawlers and Lighthouse see the same
  // title/description as DOM-capable clients.
  htmlLimitedBots: /.*/,
  experimental: {
    optimizePackageImports: ["framer-motion", "lucide-react"],
  },
};

export default nextConfig;
