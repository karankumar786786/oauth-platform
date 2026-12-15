import type { NextConfig } from "next";

// Where the Next.js server reaches auth-server. The browser never sees this URL:
// it only talks to this Next.js origin, which proxies the paths below. One origin
// means the session cookie stays first-party and no CORS is needed.
const AUTH_SERVER_URL = process.env.AUTH_SERVER_URL ?? "http://localhost:4000";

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
      { source: "/api/:path*", destination: `${AUTH_SERVER_URL}/api/:path*` },
      { source: "/oauth/:path*", destination: `${AUTH_SERVER_URL}/oauth/:path*` },
      { source: "/.well-known/:path*", destination: `${AUTH_SERVER_URL}/.well-known/:path*` },
      { source: "/userinfo", destination: `${AUTH_SERVER_URL}/userinfo` },
    ];
  },
};

export default nextConfig;
