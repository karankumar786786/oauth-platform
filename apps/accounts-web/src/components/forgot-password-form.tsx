"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { CodeInput } from "@/components/code-input";
import { ApiError, api } from "@/lib/api";
import { isServerPath } from "@/lib/return-to";

type Step = { kind: "email" } | { kind: "reset"; email: string; recoveryId: string };

export function ForgotPasswordForm({ initialEmail, returnTo }: { initialEmail: string; returnTo: string }) {
    const router = useRouter();
    const [step, setStep] = useState<Step>({ kind: "email" });
    const [email, setEmail] = useState(initialEmail);
    const [code, setCode] = useState("");
    const [error, setError] = useState<ApiError>();
    const [busy, setBusy] = useState(false);

    function fail(err: unknown) {
        setError(err instanceof ApiError ? err : new ApiError(0, "network_error", "Could not reach the server. Check your connection and try again."));
        setBusy(false);
    }

    async function sendCode(e?: FormEvent) {
        e?.preventDefault();
        setError(undefined);
        setBusy(true);
        try {
            const res = await api.post<{ recovery_id: string }>("/api/identity/recovery/start", { email });
            setCode("");
            setStep({ kind: "reset", email: email.trim().toLowerCase(), recoveryId: res.recovery_id });
            setBusy(false);
        } catch (err) {
            fail(err);
        }
    }

    async function reset(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (step.kind !== "reset") return;
        const newPassword = String(new FormData(e.currentTarget).get("new_password") ?? "");
        setError(undefined);
        setBusy(true);
        try {
            await api.post("/api/identity/recovery/complete", { recovery_id: step.recoveryId, code, new_password: newPassword });
            if (isServerPath(returnTo)) window.location.assign(returnTo);
            else {
                router.replace(returnTo);
                router.refresh();
            }
        } catch (err) {
            fail(err);
        }
    }

    if (step.kind === "email") {
        return (
            <>
                <h1 className="text-3xl font-semibold tracking-tight">Reset your password</h1>
                <p className="mt-2 text-muted-foreground">We’ll email you a 6-digit code.</p>
                <form onSubmit={sendCode} className="mt-8">
                    <FieldGroup>
                        {error && (
                            <Alert variant="destructive" role="alert">
                                <AlertDescription>{error.message}</AlertDescription>
                            </Alert>
                        )}
                        <Field>
                            <FieldLabel htmlFor="email">Email</FieldLabel>
                            <Input id="email" type="email" autoComplete="username" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} className="h-10" />
                        </Field>
                        <Button type="submit" size="lg" className="h-10 w-full" disabled={busy}>
                            {busy && <Spinner />}
                            Send code
                        </Button>
                    </FieldGroup>
                </form>
                <p className="mt-8 text-sm text-muted-foreground">
                    Remembered it?{" "}
                    <Link href={`/login?return_to=${encodeURIComponent(returnTo)}`} className="font-medium text-foreground underline underline-offset-4">
                        Sign in
                    </Link>
                </p>
            </>
        );
    }

    const passwordError = error?.fieldError("new_password");
    return (
        <>
            <h1 className="text-3xl font-semibold tracking-tight">Check your email</h1>
            <p className="mt-2 text-muted-foreground">
                If <span className="font-medium text-foreground">{step.email}</span> has an account, a code is on its way. It expires in 10 minutes.
            </p>
            <form onSubmit={reset} className="mt-8">
                <input type="email" name="username" autoComplete="username" value={step.email} readOnly hidden />
                <FieldGroup>
                    {error && !passwordError && (
                        <Alert variant="destructive" role="alert">
                            <AlertDescription>{error.message}</AlertDescription>
                        </Alert>
                    )}
                    <Field>
                        <FieldLabel htmlFor="code">Code</FieldLabel>
                        <CodeInput id="code" value={code} onChange={setCode} disabled={busy} invalid={error?.code === "invalid_code"} />
                    </Field>
                    <Field data-invalid={passwordError ? true : undefined}>
                        <FieldLabel htmlFor="new_password">New password</FieldLabel>
                        <Input id="new_password" name="new_password" type="password" autoComplete="new-password" required minLength={8} aria-invalid={!!passwordError} className="h-10" />
                        <FieldDescription>{passwordError ?? "At least 8 characters. You’ll be signed out everywhere else."}</FieldDescription>
                    </Field>
                    <Button type="submit" size="lg" className="h-10 w-full" disabled={busy || code.length !== 6}>
                        {busy && <Spinner />}
                        Set new password
                    </Button>
                </FieldGroup>
            </form>
            <p className="mt-8 text-sm text-muted-foreground">
                No email?{" "}
                <button type="button" onClick={() => sendCode()} disabled={busy} className="font-medium text-foreground underline underline-offset-4">
                    Send a new code
                </button>
            </p>
        </>
    );
}
