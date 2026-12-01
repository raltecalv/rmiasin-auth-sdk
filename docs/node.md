# Node.js server integration (`@rmiasin/auth-sdk/node` v5.1.0)

Use `RmasinServer` on trusted Node.js backends (`Express`, `Next.js Route Handlers`, `Fastify`, worker APIs) to verify consent tokens, exchange OAuth redirect authorization codes, protect routes with scope middleware, resolve public profiles, and format records for your own user database.

## 1. Initialize `RmasinServer`

```ts
import { RmasinServer } from '@rmiasin/auth-sdk/node';

export const rmasin = new RmasinServer({
  appId: process.env.RMASIN_APP_ID!,
  apiKey: process.env.RMASIN_API_KEY!, // must match app brand prefix (raltecalv_live_, rmiasin_live_, celestial_live_)
  autoTelemetry: true,                 // emits SDK_TOKEN_VERIFIED / FAILED_VALIDATION telemetry
  tokenCacheTtlMs: 10_000,             // bounded in-memory SHA-256 verification cache (set 0 to disable)
});
```

- Both UUIDs and branded `appId` strings (e.g. `RALTECALV_APP_...`) are accepted.
- The constructor validates key format and throws immediately if `appId` and `apiKey` indicate conflicting brands.

## 2. Verify a consent token & persist to your database

```ts
app.post('/api/auth/rmasin', async (req, res) => {
  const consentTokenId = req.body?.consentTokenId || req.body?.consent_token_id || req.body?.token;
  if (typeof consentTokenId !== 'string' || !consentTokenId) {
    return res.status(400).json({ error: 'consentTokenId is required' });
  }

  const verification = await rmasin.verifyConsentToken(consentTokenId);
  if (!verification.valid) {
    return res.status(401).json({
      error: verification.error ?? 'Token verification failed',
      error_code: verification.error_code,
    });
  }

  const record = rmasin.toAppDatabaseRecord(verification);
  if (!record) {
    return res.status(401).json({ error: 'Verified identity unavailable' });
  }

  const user = await db.appUser.upsert({
    where: { rmiasinIdentityId: record.rmiasin_identity_id },
    update: {
      rsidDisplay: record.rsid_display,
      rsidCanonical: record.rsid_canonical,
      trustTier: record.trust_tier,
      identityClass: record.identity_class,
      identitySubclass: record.identity_subclass,
      lifecycleStatus: record.lifecycle_status,
      grantedScopes: record.granted_scopes,
      username: record.username,
      nickname: record.nickname,
      displayName: record.display_name,
      bio: record.bio,
      description: record.description,
      profileData: record.profile_data,
      lastLoginAt: new Date(),
    },
    create: {
      rmiasinIdentityId: record.rmiasin_identity_id,
      rsidDisplay: record.rsid_display,
      rsidCanonical: record.rsid_canonical,
      trustTier: record.trust_tier,
      identityClass: record.identity_class,
      identitySubclass: record.identity_subclass,
      lifecycleStatus: record.lifecycle_status,
      brand: record.brand,
      appId: record.app_id,
      grantedScopes: record.granted_scopes,
      contactEmail: record.contact_email,
      nationOfOperation: record.nation_of_operation,
      username: record.username,
      nickname: record.nickname,
      displayName: record.display_name,
      bio: record.bio,
      description: record.description,
      profileData: record.profile_data,
    },
  });

  return res.json({ success: true, user });
});
```

### Fail-closed verification guarantees
- Enforces a 10-second gateway timeout (`AbortSignal.timeout`).
- Rejects non-JSON gateway responses (`INVALID_GATEWAY_RESPONSE`), soft error payloads (`valid: false` or `error` fields), missing `identity_id`, and expired `expires_at` timestamps (`CONSENT_TOKEN_EXPIRED`).
- Positive verification results are cached up to `tokenCacheTtlMs` keyed by `sha256(appId:token)`, capped by the token's remaining TTL. Call `rmasin.clearTokenCache()` to clear immediately.

## 3. Exchange a redirect authorization code (with PKCE)

```ts
const result = await rmasin.exchangeAuthorizationCode(
  code,
  codeVerifier, // optional PKCE verifier registered via client.registerPkceChallenge()
  redirectUri,
  state
);
if (!result.valid) {
  return res.status(401).json({ error: result.error, error_code: result.error_code });
}
```

## 4. Protect API routes with `middleware()`

```ts
app.get(
  '/api/private',
  rmasin.middleware(['identity.rsid_only', 'trust_tier.read']),
  (req, res) => {
    res.json({
      identity_id: req.rmasinUser!.identity_id,
      scopes: req.rmasinUser!.scopes,
      profile: req.rmasinUser!.profile,
      public_profile: req.rmasinUser!.public_profile,
      citizen_profile: req.rmasinUser!.citizen_profile,
      entity_profile: req.rmasinUser!.entity_profile,
    });
  }
);
```

- Expects `Authorization: Bearer <consent_token_id>`.
- Returns HTTP `401` on missing/invalid/expired tokens and HTTP `403` when any required scope is missing.
- Forwards unexpected errors via `next(err)`.

## 5. Additional `RmasinServer` methods

- `verifyConnection()` — Validates live gateway reachability, database readiness, app review status, and API key authenticity (returns `key_valid` and `error_code` such as `APPLICATION_PENDING_APPROVAL` or `INVALID_API_KEY`).
- `verifyRsid(rsid)` — Checks format (`RAI*`, `RAC*`, `RAL`, `RMI`, `CEL`) and sovereign registry presence (`{ validFormat, found, rsidDisplay }`).
- `getPublicProfile(identifier)` — Resolves strictly `PUB`-visible fields by RSID or `@username` / `username` / `reserved_handle` / `nickname` across all 6 entity classes.
- `searchPublicProfiles(query?, { identityClass?, limit? })` — Searches the public sovereign directory.
- `recordTelemetryEvent(payload)` / `getAppMetrics()` — Emit or fetch live telemetry metrics.
- `getBrand()` / `getBrandGateway()` — Inspect resolved brand and endpoint URL.
- `clearTokenCache()` — Purge cached consent token verification entries.
