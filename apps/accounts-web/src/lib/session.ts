import "server-only";
import { cookies } from "next/headers";
import type { User } from "@/lib/api";

// Where Next.js (server side) reaches the identity service directly; the browser never uses this.
export const IDENTITY_URL = process.env.IDENTITY_URL ?? "http://localhost:4001";

// Asks identity who the current visitor is, forwarding their session cookie.
// Returns null when signed out. Calling cookies() makes the caller render per request.
export async function getCurrentUser(): Promise<User | null> {
  const cookieHeader = (await cookies()).toString();
  if (!cookieHeader) return null;

  const res = await fetch(`${IDENTITY_URL}/api/identity/me`, {
    headers: { cookie: cookieHeader },
    cache: "no-store",
  });
  if (res.status === 401) return null;
  if (!res.ok) throw new Error(`identity /api/identity/me failed: ${res.status}`);
  return (await res.json()) as User;
}
