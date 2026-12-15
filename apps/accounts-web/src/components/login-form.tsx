"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { ApiError, api } from "@/lib/api";
import { BRAND } from "@/lib/brand";
import { isServerPath } from "@/lib/return-to";

type Step = { kind: "email" } | { kind: "password"; email: string; transactionId: string };

// Identifier-first sign-in: email first, then the way to prove it (password now, passkey in Phase 3)
export function LoginForm({ returnTo }: { returnTo: string }) {
    const router = useRouter();
    const [step, setStep] = useState<Step>({ kind: "email" });
    const [email, setEmail] = useState("");
    const [error, setError] = useState<string>();
    const [busy, setBusy] = useState(false);
    const passwordRef = useRef<HTMLInputElement>(null);

    function fail(err: unknown) {
        setError(err instanceof ApiError ? err.message : "Could not reach the server. Check your connection and try again.");
        setBusy(false);
    }

    async function submitEmail(e: FormEvent) {
        e.preventDefault();
        setError(undefined);
        setBusy(true);
        try {
            const res = await api.post<{ transaction_id: string }>("/api/identity/login/start", { email });
            setStep({ kind: "password", email: email.trim().toLowerCase(), transactionId: res.transaction_id });
            setBusy(false);
            requestAnimationFrame(() => passwordRef.current?.focus());
        } catch (err) {
            fail(err);
        }
    }

    async function submitPassword(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (step.kind !== "password") return;
        const password = String(new FormData(e.currentTarget).get("password") ?? "");
        setError(undefined);
        setBusy(true);
        try {
            await api.post("/api/identity/login/password", { transaction_id: step.transactionId, password });
            if (isServerPath(returnTo)) {
                window.location.assign(returnTo);
            } else {
                router.replace(returnTo);
                router.refresh();
            }
        } catch (err) {
            if (err instanceof ApiError && err.code === "login_expired") {
                // took too long: start over at the email step, keeping what they typed
                setStep({ kind: "email" });
            }
            fail(err);
        }
    }

    const errorAlert = error && (
        <Alert variant="destructive" role="alert">
            <AlertDescription>{error}</AlertDescription>
        </Alert>
    );

    if (step.kind === "email") {
        return (
            <>
                <h1 className="text-3xl font-semibold tracking-tight">Sign in</h1>
                <p className="mt-2 text-muted-foreground">Use your {BRAND.name} account.</p>
                <form onSubmit={submitEmail} className="mt-8">
                    <FieldGroup>
                        {errorAlert}
                        <Field>
                            <FieldLabel htmlFor="email">Email</FieldLabel>
                            <Input
                                id="email"
                                name="email"
                                type="email"
                                autoComplete="username"
                                required
                                autoFocus
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="h-10"
                            />
                        </Field>
                        <Button type="submit" size="lg" className="h-10 w-full" disabled={busy}>
                            {busy && <Spinner />}
                            Continue
                        </Button>
                    </FieldGroup>
                </form>
                <p className="mt-8 text-sm text-muted-foreground">
                    New to {BRAND.name}?{" "}
                    <Link href={`/signup?return_to=${encodeURIComponent(returnTo)}`} className="font-medium text-foreground underline underline-offset-4">
                        Create an account
                    </Link>
                </p>
            </>
        );
    }

    return (
        <>
            <h1 className="text-3xl font-semibold tracking-tight">Enter your password</h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-2 text-muted-foreground">
                <span className="font-medium text-foreground">{step.email}</span>
                <button
                    type="button"
                    className="text-sm underline underline-offset-4"
                    onClick={() => {
                        setError(undefined);
                        setStep({ kind: "email" });
                    }}
                >
                    Use a different email
                </button>
            </p>
            <form onSubmit={submitPassword} className="mt-8">
                {/* hidden username field so password managers save and fill the right account */}
                <input type="email" name="username" autoComplete="username" value={step.email} readOnly hidden />
                <FieldGroup>
                    {errorAlert}
                    <Field>
                        <FieldLabel htmlFor="password">Password</FieldLabel>
                        <Input ref={passwordRef} id="password" name="password" type="password" autoComplete="current-password" required className="h-10" />
                    </Field>
                    <Button type="submit" size="lg" className="h-10 w-full" disabled={busy}>
                        {busy && <Spinner />}
                        {busy ? "Signing in" : "Sign in"}
                    </Button>
                </FieldGroup>
            </form>
            <p className="mt-8 text-sm">
                <Link
                    href={`/forgot-password?email=${encodeURIComponent(step.email)}&return_to=${encodeURIComponent(returnTo)}`}
                    className="font-medium underline underline-offset-4"
                >
                    Forgot password?
                </Link>
            </p>
        </>
    );
}
