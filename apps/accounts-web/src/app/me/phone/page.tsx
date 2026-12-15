import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PhoneForm } from "@/components/verify-form";
import { Wordmark } from "@/components/wordmark";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Phone number" };

export default function PhonePage() {
    return (
        <div className="min-h-svh">
            <header className="border-b border-border">
                <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-6">
                    <Link href="/me" aria-label="Your account">
                        <Wordmark className="text-primary" />
                    </Link>
                </div>
            </header>
            <main className="mx-auto max-w-md px-6 py-12">
                <Link href="/me" className="text-sm text-muted-foreground underline underline-offset-4">
                    Back to your account
                </Link>
                <h1 className="mt-4 text-3xl font-semibold tracking-tight">Phone number</h1>
                <p className="mt-2 text-muted-foreground">Used to confirm it’s you if you lose access to your email.</p>
                <Suspense fallback={<p className="mt-8 text-muted-foreground">Loading…</p>}>
                    <PhoneGate />
                </Suspense>
            </main>
        </div>
    );
}

async function PhoneGate() {
    const user = await getCurrentUser();
    if (!user) redirect("/login?return_to=/me/phone");
    return <PhoneForm currentPhone={user.phone} />;
}
