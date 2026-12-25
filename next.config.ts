import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  // Gyroscope is needed for avatar head tracking on mobile.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), accelerometer=(self), gyroscope=(self)" },
];

/** GitHub Pages (.github/workflows/pages.yml): plain files in a subfolder, with no server. */
const isStatic = process.env.NEXT_PUBLIC_STATIC_SITE === "1";
const staticConfig: NextConfig = { reactStrictMode: true, output: "export", basePath: process.env.NEXT_PUBLIC_BASE_PATH };

const serverConfig: NextConfig = {
  reactStrictMode: true,
  // passkit-generator uses node-forge and fs; keep it out of the bundler.
  serverExternalPackages: ["passkit-generator"],
  // Pass images are read from disk at runtime; ship them with the serverless function.
  outputFileTracingIncludes: { "/api/wallet/apple": ["./public/wallet-assets/**/*"] },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        // The filename is not hashed, so `immutable` would pin an old avatar for a year.
        source: "/models/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400" }],
      },
    ];
  },
};

export default isStatic ? staticConfig : serverConfig;
