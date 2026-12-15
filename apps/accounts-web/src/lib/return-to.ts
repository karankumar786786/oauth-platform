// Where to go after sign-in. Only paths on THIS site are allowed: "https://evil.com" or
// "//evil.com" would turn the sign-in page into an open redirect for phishing links.
// Phase 3 uses this to resume /oauth/authorize after login.
export function safeReturnTo(value: string | string[] | undefined | null, fallback = "/me"): string {
  const v = Array.isArray(value) ? value[0] : value;
  if (!v) return fallback;
  // single-slash relative path only; "//host" and "/\host" are protocol-relative tricks
  if (!v.startsWith("/") || v.startsWith("//") || v.startsWith("/\\")) return fallback;
  return v;
}

// /oauth/* lives on the authorization service, so it needs a full page load, not client-side routing
export function isServerPath(path: string): boolean {
  return path.startsWith("/oauth/");
}
