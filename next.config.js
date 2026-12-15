const { withSentryConfig } = require("@sentry/nextjs/config");

// Sentry is fully optional and configured via environment variables so that
// forks can plug in their own Sentry project — or run with Sentry disabled
// (the SDK no-ops when NEXT_PUBLIC_SENTRY_DSN is unset). See .env.example.
const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN || "";
const sentryIngestOrigin = (() => {
  try {
    return SENTRY_DSN ? new URL(SENTRY_DSN).origin : "";
  } catch {
    return "";
  }
})();

// The browser PUTs uploads straight to S3. Locally and in CI that is the SeaweedFS server from
// scripts/local-s3.sh, wherever AWS_ENDPOINT_URL_S3 points; CI's E2E tests run a production build,
// so this holds in one too. Buckets are in the URL's path there (forcePathStyle), so the endpoint's
// own origin is enough.
const s3EndpointOrigin = (() => {
  if (!process.env.AWS_ENDPOINT_URL_S3) return "";
  try {
    return new URL(process.env.AWS_ENDPOINT_URL_S3).origin;
  } catch {
    return "";
  }
})();

// The regions of the buckets the browser uploads to and shows images from.
const s3RegionOrigins = [
  ...new Set(
    [
      process.env.S3_RECORDINGS_REGION,
      process.env.S3_STUDENT_ATTENDANCE_REGION,
      process.env.S3_SURVEY_SCANS_REGION,
      process.env.S3_TICKET_ATTACHMENTS_REGION,
    ].filter(Boolean),
  ),
]
  .map((region) => `https://*.s3.${region}.amazonaws.com`)
  .join(" ");

// Recordings play in the transcript dialog from signed links to their bucket.
const recordingsOrigin = process.env.S3_RECORDINGS_REGION
  ? `https://*.s3.${process.env.S3_RECORDINGS_REGION}.amazonaws.com`
  : "";

const PRINT_FONTS = ["./public/fonts/figtree/*.ttf"];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // An ablation showed agents never opened the docs the managed AGENTS.md block points to, and
  // the block made no measurable difference, so `next dev` must not write it back.
  agentRules: false,
  // CI's E2E build skips the type check its typecheck job runs on the same commit.
  typescript: { ignoreBuildErrors: process.env.CI_TYPES_CHECKED_ELSEWHERE === "1" },
  experimental: {
    optimizePackageImports: [
      "@base-ui/react",
      "react-aria",
      "react-aria-components",
      "react-day-picker",
      "date-fns-tz",
    ],
  },
  // ffmpeg-static locates its binary beside its own files; @google/genai and @aws-sdk/client-s3
  // stay external so Sentry's OpenTelemetry integrations can hook them at module load.
  serverExternalPackages: ["ffmpeg-static", "@google/genai", "@aws-sdk/client-s3"],
  outputFileTracingIncludes: {
    "/api/cron/transcriptions": [
      "./node_modules/ffmpeg-static/ffmpeg",
      "./lib/transcription/prompts/*.txt",
      "./lib/fidelity-rating/prompts/*.txt",
    ],
    // Read from disk by the print job (lib/survey/print-files.ts), in every function that runs it.
    "/api/cron/survey-print-files": PRINT_FONTS,
    "/hc/surveys/**": PRINT_FONTS,
    "/admin/surveys/**": PRINT_FONTS,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'self'; " +
              "script-src 'self' 'unsafe-inline' blob: https://unpkg.com; " +
              "style-src 'self' 'unsafe-inline'; " +
              // Scanned page images are shown from signed S3 links, as uploads are sent to them.
              `img-src 'self' data: blob: https://lh3.googleusercontent.com ${s3EndpointOrigin} ${s3RegionOrigins} https://*.s3.amazonaws.com; ` +
              `media-src 'self' ${s3EndpointOrigin} ${recordingsOrigin}; ` +
              "font-src 'self'; " +
              `connect-src 'self' ${sentryIngestOrigin} ${s3EndpointOrigin} ${s3RegionOrigins} https://*.s3.amazonaws.com; ` +
              "frame-src https://dash.shamiri.institute; " +
              "frame-ancestors 'none'; " +
              "base-uri 'self'; " +
              "form-action 'self'",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=(), geolocation=(), browsing-topics=()",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/hc",
        destination: "/hc/schedule",
        permanent: false,
      },
      {
        source: "/sc",
        destination: "/sc/schedule",
        permanent: false,
      },
      {
        source: "/fel",
        destination: "/fel/schedule",
        permanent: false,
      },
      {
        source: "/cl",
        destination: "/cl/clinical",
        permanent: false,
      },
      {
        source: "/ops/:path*",
        destination: "/admin/:path*",
        permanent: false,
      },
      {
        source: "/admin",
        destination: "/admin/schedule",
        permanent: false,
      },
      {
        source: "/ct",
        destination: "/ct/clinical",
        permanent: false,
      },
    ];
  },
};

module.exports = withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,

  release: {
    name: process.env.VERCEL_GIT_COMMIT_SHA || undefined,
  },

  // Vercel builds set CI, so their logs show whether source maps and the release reached Sentry.
  silent: !process.env.CI,

  widenClientFileUpload: true,

  // Route browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers.
  // proxy.ts excludes this route in its matcher; keep the two in sync.
  tunnelRoute: "/monitoring",

  reactComponentAnnotation: {
    enabled: true,
  },

  bundleSizeOptimizations: { excludeDebugStatements: true },
});
