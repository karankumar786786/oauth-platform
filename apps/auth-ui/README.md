# @oauth/auth-ui

Next.js (App Router) + Tailwind + shadcn/ui front end for the auth server:
sign in, create account, account page (later: consent screen, developer portal).

The browser only talks to this app. `next.config.ts` rewrites `/api`, `/oauth`,
`/.well-known` and `/userinfo` to auth-server (`AUTH_SERVER_URL`, default
`http://localhost:4000`), so the session cookie stays first-party.

```bash
bun dev:auth   # from the repo root, auth-server on :4000
bun dev:ui     # this app on :3000
```

Brand name lives in `src/lib/brand.ts`; colours in `src/app/globals.css` (`:root`).
