import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  // Gyroscope is needed for avatar head tracking on mobile.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), accelerometer=(self), gyroscope=(self)" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // passkit-generator uses node-forge and fs; keep it out of the bundler.
  serverExternalPackages: ["passkit-generator"],
  // Pass images are read from disk at runtime; ship them with the serverless function.
  outputFileTracingIncludes: { "/api/wallet/apple": ["./public/wallet-assets/**/*"] },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/models/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
};

export default nextConfig;
