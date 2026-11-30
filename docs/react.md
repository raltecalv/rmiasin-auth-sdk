# React and browser integration

The React entry point is `@rmiasin/auth-sdk/react` (v5.0.1). It exports `RmasinAuthProvider`, `RmasinLoginButton`, `useRmasinAuth`, and `SDK_VERSION`.

## Login button

```tsx
import { RmasinLoginButton } from '@rmiasin/auth-sdk/react';

export function LoginPage() {
  return (
    <RmasinLoginButton
      appId={import.meta.env.VITE_RMASIN_APP_ID}
      brand="RALTECALV"
      scopes={['identity.rsid_only', 'trust_tier.read']}
      redirectUri={`${window.location.origin}/auth/callback`}
      mode="popup"
      onSuccess={async (auth) => {
        const response = await fetch('/api/auth/rmasin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            consentTokenId: auth.consent_token_id || auth.token,
          }),
        });

        if (!response.ok) {
          throw new Error('Could not establish an application session');
        }
      }}
      onError={(error) => console.error(error.message)}
    />
  );
}
```

Available button options:

- `mode`: `popup` or `redirect` (default: `popup`)
- `redirectUri`: optional OAuth callback URI override
- `storagePrefix`: optional `localStorage`/`sessionStorage` key prefix matching `useRmasinAuth({ storagePrefix })`
- `size`: `sm`, `md`, or `lg`
- `theme`: `sovereign-dark`, `terracotta`, `verdigris`, `minimal-light`, `raltecalv-gold`, or `celestial-blue`
- `scopes`: consent scopes requested for this login
- `brand`, `portalUrl`, and `apiUrl`: optional configuration overrides
- `onSuccess` and `onError`: callbacks for the login result

The browser callback is for client UI flow; it does not replace server-side token verification.

## Shared state with `RmasinAuthProvider` and `useRmasinAuth`

Wrap your application with `<RmasinAuthProvider>` to share a single session context across components. Even without a provider, multiple `useRmasinAuth` hooks and `<RmasinLoginButton>` instances share redirect callback processing by `(storagePrefix, search)` (preventing duplicate state consumption on `/auth/callback`), synchronize automatically across tabs and windows via `storage` and `rmiasin:session-changed` events, and automatically reject or log out expired tokens (including negative `expires_in` or `0` TTL payloads).

```tsx
import { RmasinAuthProvider, useRmasinAuth } from '@rmiasin/auth-sdk/react';

export function AppWrapper({ children }: { children: React.ReactNode }) {
  return (
    <RmasinAuthProvider
      appId={import.meta.env.VITE_RMASIN_APP_ID}
      brand="RALTECALV"
      scopes={['identity.rsid_only', 'trust_tier.read']}
    >
      {children}
    </RmasinAuthProvider>
  );
}

export function AccountControl() {
  const {
    isAuthenticated,
    user,
    isLoading,
    error,
    loginWithPopup,
    logout,
  } = useRmasinAuth();

  if (isLoading) return <p>Connecting…</p>;

  if (isAuthenticated && user) {
    return (
      <div>
        <span>{user.rsid_display} · {user.trust_tier}</span>
        <button onClick={logout}>Sign out</button>
      </div>
    );
  }

  return (
    <>
      {error && <p role="alert">{error}</p>}
      <button onClick={() => loginWithPopup()}>Log in with RMIASIN</button>
    </>
  );
}
```

When the URL contains a redirect OAuth callback (`code` & `state`), `useRmasinAuth` coalesces and runs `client.handleRedirectCallback()` once automatically (even across sibling unprovided components and React StrictMode remounts), exchanges and verifies the code with the enclave gateway (failing closed if verification fails), and updates `session` and `user`. The hook also exposes `client`, `session`, `brand`, `loginWithRedirect`, `verifyConnection`, `verifyRsid`, `recordTelemetryEvent`, and `getMetrics`, while `@rmiasin/auth-sdk/react` exports `SDK_VERSION`.

## Framework-agnostic browser client

```ts
import { RmasinClient } from '@rmiasin/auth-sdk';

const client = new RmasinClient({
  appId: import.meta.env.VITE_RMASIN_APP_ID,
  brand: 'RALTECALV',
  scopes: ['identity.rsid_only', 'trust_tier.read'],
});

const auth = await client.loginWithPopup();
console.log(auth.identity.rsid_display);

// Send the consent token reference to your backend for verification.
```

`RmasinClient` also supports `loginWithRedirect`, `handleRedirectCallback`, `exchangeCodeForSession`, `getSession`, `saveSession`, `isTokenExpired`, `getRemainingTtlMs`, and `logout`.

## Connection checks

`client.verifyConnection()` and the hook’s `verifyConnection()` perform a public registry reachability check. Use this for gateway diagnostics, not authentication. Never pass a server API key from browser code.
