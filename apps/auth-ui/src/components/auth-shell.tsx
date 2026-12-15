import type { ReactNode } from "react";
import { BRAND } from "@/lib/brand";
import { KeyEdge } from "@/components/key-edge";
import { Wordmark } from "@/components/wordmark";

// Split layout for sign-in / sign-up (and later the consent screen):
// a verdigris panel that says whose door this is, and a quiet form column.
//
//  desktop                                  mobile
//  ┌───────────────┬──────────────────┐     ┌──────────────────┐
//  │ ⚷ Latch       │                  │     │ ⚷ Latch          │
//  │               │  Sign in         │     │ ╲/╲_/╲/╲_/╲ (key) │
//  │ One account…  │  [email]         │     ├──────────────────┤
//  │               │  [password]      │     │ Sign in          │
//  │ ╲/╲_/╲/╲_ key │  [ Sign in ]     │     │ [email] …        │
//  └───────────────┴──────────────────┘     └──────────────────┘
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    // mobile: the band takes only the height it needs (auto), the form gets the rest (1fr)
    <div className="grid min-h-svh grid-rows-[auto_1fr] md:grid-cols-[minmax(320px,5fr)_7fr] md:grid-rows-1">
      <aside className="relative flex flex-col justify-between overflow-hidden bg-primary px-6 pt-6 pb-0 text-primary-foreground md:px-12 md:pt-12">
        <Wordmark />
        <div className="hidden max-w-[34ch] md:block">
          <p className="text-2xl leading-snug font-semibold text-balance">
            One account for every app that offers Sign in with {BRAND.name}.
          </p>
          <p className="mt-4 text-primary-foreground/75">
            Apps you sign in to never see your password. You choose what each one can access.
          </p>
        </div>
        <KeyEdge className="-mx-6 mt-6 h-10 w-[calc(100%+3rem)] md:-mx-12 md:h-16 md:w-[calc(100%+6rem)]" />
      </aside>

      <main className="flex items-start px-6 py-10 md:items-center md:px-16">
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
