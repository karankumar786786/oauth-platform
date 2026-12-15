import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Separator } from "@/components/ui/separator";
import { SignOutButton } from "@/components/sign-out-button";
import { Wordmark } from "@/components/wordmark";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Your account" };

export default function MePage() {
  return (
    <div className="min-h-svh">
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-6">
          <Wordmark className="text-primary" />
          <SignOutButton />
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-6 py-12">
        <Suspense fallback={<p className="text-muted-foreground">Loading your account…</p>}>
          <Account />
        </Suspense>
      </main>
    </div>
  );
}

async function Account() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?return_to=/me");

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">{user.name ? `Hi, ${user.name}` : "Your account"}</h1>
      <p className="mt-2 text-muted-foreground">This is the information apps can see when you allow them to.</p>

      <dl className="mt-10 max-w-xl">
        <Row label="Name">{user.name ?? <span className="text-muted-foreground">Not set</span>}</Row>
        <Separator />
        <Row label="Email">
          {user.email}
          {user.emailVerified ? (
            <span className="ml-2 text-sm text-primary">Verified</span>
          ) : (
            <Link href="/verify-email?return_to=/me" className="ml-2 text-sm font-medium underline underline-offset-4">
              Verify
            </Link>
          )}
        </Row>
        <Separator />
        <Row label="Phone">
          {user.phone && user.phoneVerified ? user.phone : <span className="text-muted-foreground">Not added</span>}
          <Link href="/me/phone" className="ml-2 text-sm font-medium underline underline-offset-4">
            {user.phone ? "Change" : "Add"}
          </Link>
        </Row>
        <Separator />
        <Row label="Account ID">
          <span className="font-mono text-sm break-all">{user.id}</span>
        </Row>
      </dl>
    </>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-4 sm:grid-cols-[10rem_1fr] sm:gap-6">
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
