// Browser-side fetch wrapper for our own /api (rewritten to the identity service by next.config.ts).
// Same origin, so the session cookie goes along automatically; errors arrive in the
// server's one shape: { error, error_description, details }.

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "ApiError";
  }

  // First message for one field, e.g. err.fieldError("email")
  fieldError(field: string): string | undefined {
    return this.details?.[field]?.[0];
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method,
    credentials: "same-origin",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => undefined);
  if (!res.ok) {
    throw new ApiError(
      res.status,
      data?.error ?? "server_error",
      data?.error_description ?? `Request failed (${res.status})`,
      data?.details,
    );
  }
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body),
  patch: <T>(path: string, body: unknown) => request<T>("PATCH", path, body),
  delete: <T>(path: string) => request<T>("DELETE", path),
};

export type User = {
  id: string;
  email: string;
  name?: string;
  emailVerified: boolean;
  phone?: string;
  phoneVerified: boolean;
};
