"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { CodeInput } from "@/components/code-input";
import { ApiError, api } from "@/lib/api";
import { isServerPath } from "@/lib/return-to";

function go(router: ReturnType<typeof useRouter>, path: string) {
    if (isServerPath(path)) window.location.assign(path);
    else {
        router.replace(path);
        router.refresh();
    }
}

function message(err: unknown) {
    return err instanceof ApiError ? err.message : "Could not reach the server. Check your connection and try again.";
}

// Enter the code from the signup/verification email
export function VerifyEmailForm({ email, returnTo }: { email: string; returnTo: string }) {
    const router = useRouter();
    const [code, setCode] = useState("");
    const [error, setError] = useState<string>();
    const [notice, setNotice] = useState<string>();
    const [busy, setBusy] = useState(false);

    async function verify(value = code) {
        setError(undefined);
        setNotice(undefined);
        setBusy(true);
        try {
            await api.post("/api/identity/email/verify", { code: value });
            go(router, returnTo);
        } catch (err) {
            setError(message(err));
            setCode("");
            setBusy(false);
        }
    }

    async function resend() {
        setError(undefined);
        setBusy(true);
        try {
            await api.post("/api/identity/email/verification");
            setNotice("We sent a new code. Older codes no longer work.");
        } catch (err) {
            setError(message(err));
        }
        setBusy(false);
    }

    return (
        <>
            <h1 className="text-3xl font-semibold tracking-tight">Verify your email</h1>
            <p className="mt-2 text-muted-foreground">
                Enter the 6-digit code we sent to <span className="font-medium text-foreground">{email}</span>.
            </p>
            <form
                className="mt-8"
                onSubmit={(e: FormEvent) => {
                    e.preventDefault();
                    verify();
                }}
            >
                <FieldGroup>
                    {error && (
                        <Alert variant="destructive" role="alert">
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}
                    {notice && <p className="text-sm text-muted-foreground" role="status">{notice}</p>}
                    <Field>
                        <FieldLabel htmlFor="code">Code</FieldLabel>
                        <CodeInput id="code" value={code} onChange={setCode} onComplete={(v) => verify(v)} disabled={busy} invalid={!!error} />
                    </Field>
                    <Button type="submit" size="lg" className="h-10 w-full" disabled={busy || code.length !== 6}>
                        {busy && <Spinner />}
                        Verify email
                    </Button>
                </FieldGroup>
            </form>
            <p className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                <button type="button" onClick={resend} disabled={busy} className="font-medium underline underline-offset-4">
                    Send a new code
                </button>
                <Link href={returnTo} className="text-muted-foreground underline underline-offset-4">
                    Do this later
                </Link>
            </p>
        </>
    );
}

// Add or change a phone number: number → SMS code
export function PhoneForm({ currentPhone }: { currentPhone?: string }) {
    const router = useRouter();
    const [sentTo, setSentTo] = useState<string>();
    const [code, setCode] = useState("");
    const [error, setError] = useState<ApiError>();
    const [busy, setBusy] = useState(false);

    async function sendCode(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const phone = String(new FormData(e.currentTarget).get("phone") ?? "");
        setError(undefined);
        setBusy(true);
        try {
            const res = await api.post<{ sent_to: string }>("/api/identity/phone", { phone });
            setSentTo(res.sent_to);
            setCode("");
        } catch (err) {
            setError(err instanceof ApiError ? err : new ApiError(0, "network_error", message(err)));
        }
        setBusy(false);
    }

    async function verify(value = code) {
        setError(undefined);
        setBusy(true);
        try {
            await api.post("/api/identity/phone/verify", { code: value });
            go(router, "/me");
        } catch (err) {
            setError(err instanceof ApiError ? err : new ApiError(0, "network_error", message(err)));
            setCode("");
            setBusy(false);
        }
    }

    if (!sentTo) {
        const phoneError = error?.fieldError("phone");
        return (
            <form onSubmit={sendCode} className="mt-8">
                <FieldGroup>
                    {error && !phoneError && (
                        <Alert variant="destructive" role="alert">
                            <AlertDescription>{error.message}</AlertDescription>
                        </Alert>
                    )}
                    <Field data-invalid={phoneError ? true : undefined}>
                        <FieldLabel htmlFor="phone">Phone number</FieldLabel>
                        <Input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="+91 98765 43210" defaultValue={currentPhone} required aria-invalid={!!phoneError} className="h-10" />
                        <p className={phoneError ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
                            {phoneError ?? "Include your country code. We’ll text you a code."}
                        </p>
                    </Field>
                    <Button type="submit" size="lg" className="h-10 w-full" disabled={busy}>
                        {busy && <Spinner />}
                        Send code
                    </Button>
                </FieldGroup>
            </form>
        );
    }

    return (
        <form
            className="mt-8"
            onSubmit={(e) => {
                e.preventDefault();
                verify();
            }}
        >
            <FieldGroup>
                <p className="text-muted-foreground">
                    Enter the code we texted to <span className="font-medium text-foreground">{sentTo}</span>.
                </p>
                {error && (
                    <Alert variant="destructive" role="alert">
                        <AlertDescription>{error.message}</AlertDescription>
                    </Alert>
                )}
                <Field>
                    <FieldLabel htmlFor="code">Code</FieldLabel>
                    <CodeInput id="code" value={code} onChange={setCode} onComplete={(v) => verify(v)} disabled={busy} invalid={!!error} />
                </Field>
                <Button type="submit" size="lg" className="h-10 w-full" disabled={busy || code.length !== 6}>
                    {busy && <Spinner />}
                    Verify number
                </Button>
                <button type="button" className="self-start text-sm underline underline-offset-4" onClick={() => setSentTo(undefined)}>
                    Use a different number
                </button>
            </FieldGroup>
        </form>
    );
}
