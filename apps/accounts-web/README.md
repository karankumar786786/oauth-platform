# @oauth/accounts-web

Next.js (App Router) + Tailwind + shadcn/ui front end for the auth server:
sign in, create account, account page (later: consent screen, developer portal).

The browser only talks to this app. `next.config.ts` rewrites `/api/identity/*` to the
identity service (`IDENTITY_URL`, default `http://localhost:4001`) and `/oauth`, `/.well-known`,
`/userinfo` (and, until the developer console exists, `/developer`) to the authorization
service (`AUTHORIZATION_URL`, default `http://localhost:4002`), so the session cookie stays first-party.

```bash
bun dev:identity        # from the repo root, :4001
bun dev:authorization   # :4002
bun dev:accounts        # this app, :3000
```

Brand name lives in `src/lib/brand.ts`; colours in `src/app/globals.css` (`:root`).
