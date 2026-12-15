import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth-shell";
import { FormSkeleton } from "@/components/form-skeleton";
import { ForgotPasswordForm } from "@/components/forgot-password-form";
import { safeReturnTo } from "@/lib/return-to";

export const metadata: Metadata = { title: "Reset password" };

export default function ForgotPasswordPage({ searchParams }: PageProps<"/forgot-password">) {
    return (
        <AuthShell>
            <Suspense fallback={<FormSkeleton />}>
                <ForgotPasswordGate searchParams={searchParams} />
            </Suspense>
        </AuthShell>
    );
}

async function ForgotPasswordGate({ searchParams }: Pick<PageProps<"/forgot-password">, "searchParams">) {
    const params = await searchParams;
    const email = typeof params.email === "string" ? params.email : "";
    return <ForgotPasswordForm initialEmail={email} returnTo={safeReturnTo(params.return_to)} />;
}
