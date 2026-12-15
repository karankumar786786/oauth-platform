import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { FormSkeleton } from "@/components/form-skeleton";
import { SignupForm } from "@/components/signup-form";
import { safeReturnTo } from "@/lib/return-to";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Create account" };

export default function SignupPage({ searchParams }: PageProps<"/signup">) {
  return (
    <AuthShell>
      <Suspense fallback={<FormSkeleton />}>
        <SignupGate searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function SignupGate({ searchParams }: Pick<PageProps<"/signup">, "searchParams">) {
  const returnTo = safeReturnTo((await searchParams).return_to);
  if (await getCurrentUser()) redirect(returnTo);
  return <SignupForm returnTo={returnTo} />;
}
