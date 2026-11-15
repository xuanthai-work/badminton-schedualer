import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Content-Security-Policy",
    value: `
      default-src 'self';
      script-src 'self' 'unsafe-eval' 'unsafe-inline' https://va.vercel-scripts.com;
      style-src 'self' 'unsafe-inline';
      img-src 'self' data: blob: https://*.supabase.co https://img.vietqr.io https://api.qrserver.com https://tile.openstreetmap.org https://*.tile.openstreetmap.org https://*.google.com https://*.googleusercontent.com https://*.googleapis.com https://*.gstatic.com;
      connect-src 'self' https://*.supabase.co wss://*.supabase.co https://img.vietqr.io https://vitals.vercel-insights.com https://va.vercel-scripts.com;
      frame-src 'self' https://www.openstreetmap.org https://maps.google.com https://www.google.com;
      frame-ancestors 'none';
    `
      .replace(/\s{2,}/g, " ")
      .trim(),
  },
];

const nextConfig: NextConfig = {
  // Bake the deploy's commit SHA into the client bundle so it can detect when a
  // newer version has been deployed (see /api/version + UpdatePrompt).
  env: {
    NEXT_PUBLIC_APP_VERSION: process.env.VERCEL_GIT_COMMIT_SHA || "dev",
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
