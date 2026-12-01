# Quickstart (`@rmiasin/auth-sdk` v5.1.0)

Add **"Log in with RMASIN"** to your web and backend application in under 5 minutes.

## 1. Register your application

Register an application in the [Developer Apps Dashboard](https://rmiasin.raltecalv.com/apps):
- Choose a brand namespace (`RALTECALV`, `RMIASIN`, or `CELESTIAL`).
- Add your exact OAuth Redirect URIs (e.g. `http://localhost:3000/auth/callback`, `https://yourapp.com/auth/callback`).
- Pick the minimum scopes required from the 20 standard scopes (`identity.rsid_only`, `trust_tier.read`, `profile.identity.read`, etc.).
- Select `VERIFIED_PARTNER` or `EXTERNAL_DEVELOPER`. Never select `NATIVE` unless your app is a first-party hardware-attested binary.

The SDK strictly handles SSO, consent, RSID checks, and Public Directory queries—it cannot register identities, and game-engine NPC RSPEARE SDKs are maintained separately.

## 2. Install

```bash
npm install @rmiasin/auth-sdk
```

Requirements: Node.js `>= 18.0.0` (dual ESM/CJS + TypeScript types). React `>= 18.0.0` is optional for `@rmiasin/auth-sdk/react`.

## 3. Configure environment variables

Expose only your `appId` in browser code. Keep `apiKey` strictly on the server.

```dotenv
# Browser (Vite / Next.js)
VITE_RMASIN_APP_ID=RALTECALV_APP_ACME_5E8D
# NEXT_PUBLIC_RMASIN_APP_ID=RALTECALV_APP_ACME_5E8D

# Server only (never ship to browser)
RMASIN_APP_ID=RALTECALV_APP_ACME_5E8D
RMASIN_API_KEY=raltecalv_live_your_secret_key
```

## 4. Add login in your frontend

Choose popup mode (`mode="popup"`) or redirect mode with automatic S256 PKCE (`mode="redirect"`):

```tsx
import { RmasinLoginButton } from '@rmiasin/auth-sdk/react';

export function LoginButton() {
  return (
    <RmasinLoginButton
      appId={import.meta.env.VITE_RMASIN_APP_ID}
      scopes={['identity.rsid_only', 'trust_tier.read', 'profile.identity.read']}
      mode="popup"
      onSuccess={async (auth) => {
        await fetch('/api/auth/rmasin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ consentTokenId: auth.consent_token_id || auth.token }),
        });
      }}
      onError={(err) => console.error(err.message)}
    />
  );
}
```

## 5. Verify on your server & check gateway health

```ts
import { RmasinServer } from '@rmiasin/auth-sdk/node';

const rmasin = new RmasinServer({
  appId: process.env.RMASIN_APP_ID!,
  apiKey: process.env.RMASIN_API_KEY!,
});

// Optional startup diagnostic
const health = await rmasin.verifyConnection();
console.log(health.connected, health.status, health.error_code);

// Verify consent token inside POST /api/auth/rmasin
const verification = await rmasin.verifyConsentToken(consentTokenId);
if (!verification.valid) throw new Error(verification.error || 'Invalid consent token');
```

## 6. Store the user in your own database

The sovereign registry does not store consumer application user rows. Format verified claims with `rmasin.toAppDatabaseRecord(verification)` and upsert into your own `app_users` table (see SQL/Prisma/Drizzle/Mongoose schemas exported in `DATABASE_SCHEMAS`).

## Security checklist

- Never put `RMASIN_API_KEY` in client bundles or `VITE_*` / `NEXT_PUBLIC_*` variables.
- Never trust identity claims sent directly by the browser without calling `rmiasin.verifyConsentToken()` or `rmasin.exchangeAuthorizationCode()` on your backend.
- Request minimum required scopes and check `verification.scopes` on protected routes.
- Use `rmasin.middleware([...])` for Bearer-authenticated API endpoints.
