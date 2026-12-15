import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";

export default function NotFound() {
  return (
    <AuthShell>
      <h1 className="text-3xl font-semibold tracking-tight">This page doesn’t exist</h1>
      <p className="mt-2 text-muted-foreground">Check the address, or go to your account.</p>
      <Link href="/me" className="mt-8 inline-block font-medium underline underline-offset-4">
        Go to your account
      </Link>
    </AuthShell>
  );
}
