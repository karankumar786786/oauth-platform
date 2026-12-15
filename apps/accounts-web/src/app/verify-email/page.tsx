import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { FormSkeleton } from "@/components/form-skeleton";
import { VerifyEmailForm } from "@/components/verify-form";
import { safeReturnTo } from "@/lib/return-to";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Verify your email" };

export default function VerifyEmailPage({ searchParams }: PageProps<"/verify-email">) {
    return (
        <AuthShell>
            <Suspense fallback={<FormSkeleton />}>
                <VerifyEmailGate searchParams={searchParams} />
            </Suspense>
        </AuthShell>
    );
}

async function VerifyEmailGate({ searchParams }: Pick<PageProps<"/verify-email">, "searchParams">) {
    const returnTo = safeReturnTo((await searchParams).return_to);
    const user = await getCurrentUser();
    if (!user) redirect(`/login?return_to=${encodeURIComponent(`/verify-email?return_to=${returnTo}`)}`);
    if (user.emailVerified) redirect(returnTo);
    return <VerifyEmailForm email={user.email} returnTo={returnTo} />;
}
