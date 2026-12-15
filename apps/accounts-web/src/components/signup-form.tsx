"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { ApiError, api } from "@/lib/api";
import { BRAND } from "@/lib/brand";
import { isServerPath } from "@/lib/return-to";

export function SignupForm({ returnTo }: { returnTo: string }) {
  const router = useRouter();
  const [error, setError] = useState<ApiError>();
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    const name = String(form.get("name") ?? "").trim();
    setError(undefined);
    setBusy(true);
    try {
      await api.post("/api/identity/signup", { email, password, ...(name ? { name } : {}) });
      // sign the new account straight in, then continue where they were going
      await api.post("/api/identity/login", { email, password });
      if (isServerPath(returnTo)) {
        window.location.assign(returnTo);
      } else {
        router.replace(returnTo);
        router.refresh();
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err
          : new ApiError(0, "network_error", "Could not reach the server. Check your connection and try again."),
      );
      setBusy(false);
    }
  }

  const emailError = error?.fieldError("email");
  const passwordError = error?.fieldError("password");
  const formError = error && !emailError && !passwordError ? error.message : undefined;

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Create your account</h1>
      <p className="mt-2 text-muted-foreground">One {BRAND.name} account works with every app that supports it.</p>

      <form onSubmit={onSubmit} className="mt-8">
        <FieldGroup>
          {formError && (
            <Alert variant="destructive" role="alert">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}
          <Field>
            <FieldLabel htmlFor="name">Name</FieldLabel>
            <Input id="name" name="name" autoComplete="name" className="h-10" />
            <FieldDescription>Optional. Shown to apps you choose to share your profile with.</FieldDescription>
          </Field>
          <Field data-invalid={emailError ? true : undefined}>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input id="email" name="email" type="email" autoComplete="email" required aria-invalid={!!emailError} className="h-10" />
            <FieldError errors={emailError ? [{ message: emailError }] : undefined} />
          </Field>
          <Field data-invalid={passwordError ? true : undefined}>
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              aria-invalid={!!passwordError}
              className="h-10"
            />
            {passwordError ? (
              <FieldError errors={[{ message: passwordError }]} />
            ) : (
              <FieldDescription>At least 8 characters.</FieldDescription>
            )}
          </Field>
          <Button type="submit" size="lg" className="h-10 w-full" disabled={busy}>
            {busy && <Spinner />}
            {busy ? "Creating account" : "Create account"}
          </Button>
        </FieldGroup>
      </form>

      <p className="mt-8 text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href={`/login?return_to=${encodeURIComponent(returnTo)}`} className="font-medium text-foreground underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </>
  );
}
