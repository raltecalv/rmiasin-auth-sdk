# React and browser integration (`v5.1.0`)

Use `@rmiasin/auth-sdk/react` for React 18+ applications and `@rmiasin/auth-sdk` (`RmasinClient`) for framework-agnostic browser code.

## CORS & browser safety

Browser calls made by `RmasinClient` send `app_id` and `sdk_version` in the JSON body using standard `Content-Type: application/json` requests—no custom HTTP headers (`x-rmiasin-*`) or API secrets are sent from the browser, avoiding CORS preflight blocks across strict browser origins.

## `<RmasinLoginButton>`

```tsx
import { RmasinLoginButton } from '@rmiasin/auth-sdk/react';

export function LoginPage() {
  return (
    <RmasinLoginButton
      appId={import.meta.env.VITE_RMASIN_APP_ID}
      brand="RALTECALV"
      scopes={['identity.rsid_only', 'trust_tier.read', 'profile.identity.read']}
      redirectUri={`${window.location.origin}/auth/callback`}
      mode="popup"
      theme="raltecalv-gold"
      size="md"
      onSuccess={async (auth) => {
        const res = await fetch('/api/auth/rmasin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ consentTokenId: auth.consent_token_id || auth.token }),
        });
        if (!res.ok) throw new Error('Session verification failed');
      }}
      onError={(error) => console.error(error.message)}
    />
  );
}
```

Button props:
- `appId` *(required)*: Registered UUID or branded app ID (e.g. `RALTECALV_APP_...`).
- `mode`: `'popup'` *(default)* or `'redirect'`.
- `redirectUri`: Callback URL for redirect mode (defaults to `window.location.origin`).
- `storagePrefix`: Custom `localStorage`/`sessionStorage` prefix for isolating multiple client instances.
- `theme`: `'sovereign-dark' | 'terracotta' | 'verdigris' | 'minimal-light' | 'raltecalv-gold' | 'celestial-blue'`.
- `size`: `'sm' | 'md' | 'lg'`.
- `scopes`, `brand`, `portalUrl`, `apiUrl`, `label`, `showIcon`, `className`, `onSuccess`, `onError`.

## `<RmasinAuthProvider>` and `useRmasinAuth`

Wrap your app with `<RmasinAuthProvider>` to share session state across components (or pass config directly to `useRmasinAuth(config)`):

```tsx
import { RmasinAuthProvider, useRmasinAuth } from '@rmiasin/auth-sdk/react';

export function AppWrapper({ children }: { children: React.ReactNode }) {
  return (
    <RmasinAuthProvider
      appId={import.meta.env.VITE_RMASIN_APP_ID}
      scopes={['identity.rsid_only', 'trust_tier.read', 'profile.identity.read']}
      redirectUri={`${window.location.origin}/auth/callback`}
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
    loginWithRedirect,
    logout,
  } = useRmasinAuth();

  if (isLoading) return <p>Connecting to sovereign enclave…</p>;

  if (isAuthenticated && user) {
    return (
      <div>
        <span>{user.username ? `@${user.username}` : user.rsid_display} · {user.trust_tier}</span>
        <button onClick={logout}>Sign out</button>
      </div>
    );
  }

  return (
    <>
      {error && <p role="alert">{error}</p>}
      <button onClick={() => loginWithPopup()}>Log in (Popup)</button>
      <button onClick={() => loginWithRedirect()}>Log in (Redirect)</button>
    </>
  );
}
```

### Automatic behaviors
- **Redirect Callback Coalescing**: When URL parameters contain an OAuth redirect (`code` and `state`), `useRmasinAuth` automatically runs `client.handleRedirectCallback()` once per `(storagePrefix, search)`—safe under React StrictMode double-mounts and sibling hooks—verifies CSRF `state`, exchanges the code + PKCE `code_verifier`, cleans auth query parameters from the URL bar, and fails closed if verification rejects.
- **Cross-Tab & Timer Sync**: Sessions sync automatically via `storage`, `rmiasin:session-changed`, and `visibilitychange`, and purge immediately when expired (including `expires_in <= 0`).
- **Complete `useRmasinAuth()` Return Object**:
  `{ client, session, user, isAuthenticated, isLoading, error, brand, loginWithPopup, loginWithRedirect, logout, verifyConnection, verifyRsid, getPublicProfile, searchPublicProfiles, recordTelemetryEvent, getMetrics }`

## Browser `RmasinClient` & Public Directory

```ts
import { RmasinClient, validateRsidFormat } from '@rmiasin/auth-sdk';

const client = new RmasinClient({
  appId: import.meta.env.VITE_RMASIN_APP_ID,
  scopes: ['identity.rsid_only', 'trust_tier.read', 'profile.identity.read'],
});

// Check RSID format locally or against live registry (supports RAI1-*, RAC1-*, RAL, RMI, CEL)
validateRsidFormat('RAI1-812D-APKV-GTD0'); // true
const lookup = await client.verifyRsid('RAI1-812D-APKV-GTD0');

// Query strictly PUB-visible dossiers by RSID or @username without auth
const byHandle = await client.getPublicProfile('@novamax');
const results = await client.searchPublicProfiles('research', { identityClass: 'INSTITUTION', limit: 20 });
const shareUrl = client.getShareableProfileUrl('@novamax');
```

## Connection check disclaimer

`client.verifyConnection()` and `useRmasinAuth().verifyConnection()` perform a public application reachability check (`key_valid: false`). Always validate server API keys with `RmasinServer.verifyConnection()` on your backend.
