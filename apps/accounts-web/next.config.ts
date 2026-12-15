import type { NextConfig } from "next";

// accounts-web is the only origin the browser talks to for sign-in and account pages.
// It proxies to two separate backend services, so the session cookie stays first-party
// and no CORS is needed. The browser never sees these internal URLs.
const IDENTITY_URL = process.env.IDENTITY_URL ?? "http://localhost:4001";
const AUTHORIZATION_URL = process.env.AUTHORIZATION_URL ?? "http://localhost:4002";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [
      // authentication server: accounts, sessions
      { source: "/api/identity/:path*", destination: `${IDENTITY_URL}/api/identity/:path*` },
      // authorization server: OAuth/OIDC endpoints (Phase 4+)
      { source: "/oauth/:path*", destination: `${AUTHORIZATION_URL}/oauth/:path*` },
      { source: "/.well-known/:path*", destination: `${AUTHORIZATION_URL}/.well-known/:path*` },
      { source: "/userinfo", destination: `${AUTHORIZATION_URL}/userinfo` },
      // Temporary until the separate developer console (Phase 5) takes over
      { source: "/developer/:path*", destination: `${AUTHORIZATION_URL}/developer/:path*` },
    ];
  },
};

export default nextConfig;
