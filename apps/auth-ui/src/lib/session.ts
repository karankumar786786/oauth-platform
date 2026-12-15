import "server-only";
import { cookies } from "next/headers";
import type { User } from "@/lib/api";

// Where Next.js (server side) reaches auth-server directly; the browser never uses this.
export const AUTH_SERVER_URL = process.env.AUTH_SERVER_URL ?? "http://localhost:4000";

// Asks auth-server who the current visitor is, forwarding their session cookie.
// Returns null when signed out. Calling cookies() makes the caller render per request.
export async function getCurrentUser(): Promise<User | null> {
  const cookieHeader = (await cookies()).toString();
  if (!cookieHeader) return null;

  const res = await fetch(`${AUTH_SERVER_URL}/api/auth/me`, {
    headers: { cookie: cookieHeader },
    cache: "no-store",
  });
  if (res.status === 401) return null;
  if (!res.ok) throw new Error(`auth-server /api/auth/me failed: ${res.status}`);
  return (await res.json()) as User;
}
