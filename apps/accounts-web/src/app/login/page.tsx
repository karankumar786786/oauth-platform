import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { FormSkeleton } from "@/components/form-skeleton";
import { LoginForm } from "@/components/login-form";
import { safeReturnTo } from "@/lib/return-to";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthShell>
      {/* searchParams and the session cookie are per-request, so they render inside Suspense */}
      <Suspense fallback={<FormSkeleton />}>
        <LoginGate searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function LoginGate({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const returnTo = safeReturnTo((await searchParams).return_to);
  // Already signed in: skip the form and continue (e.g. straight back to /oauth/authorize)
  if (await getCurrentUser()) redirect(returnTo);
  return <LoginForm returnTo={returnTo} />;
}
