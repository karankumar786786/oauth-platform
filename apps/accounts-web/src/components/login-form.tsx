"use client";

import { useState, type FormEvent } from "react";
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

export function LoginForm({ returnTo }: { returnTo: string }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setError(undefined);
    setBusy(true);
    try {
      await api.post("/api/identity/login", { email: form.get("email"), password: form.get("password") });
      if (isServerPath(returnTo)) {
        window.location.assign(returnTo);
      } else {
        router.replace(returnTo);
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not reach the server. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Sign in</h1>
      <p className="mt-2 text-muted-foreground">Use your {BRAND.name} account.</p>

      <form onSubmit={onSubmit} className="mt-8">
        <FieldGroup>
          {error && (
            <Alert variant="destructive" role="alert">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <Field>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input id="email" name="email" type="email" autoComplete="email" required className="h-10" />
          </Field>
          <Field>
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <Input id="password" name="password" type="password" autoComplete="current-password" required className="h-10" />
          </Field>
          <Button type="submit" size="lg" className="h-10 w-full" disabled={busy}>
            {busy && <Spinner />}
            {busy ? "Signing in" : "Sign in"}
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
