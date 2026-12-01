# Brand gateways and API reference (`v5.1.0`)

SDK `5.1.0` and protocol `5.1.0` target RMIASIN Schema `0300`.

## Brand gateway map

| Brand | Live API key prefix | Test API key prefix | App ID prefix | Gateway |
| :--- | :--- | :--- | :--- | :--- |
| `RALTECALV` | `raltecalv_live_` | `raltecalv_test_` | `RALTECALV_APP_` | `https://axabpwxfvqsjpyvevaeg.supabase.co/functions/v1/extension-api?brand=RALTECALV` |
| `RMIASIN` | `rmiasin_live_` | `rmiasin_test_` | `RMIASIN_APP_` | `https://axabpwxfvqsjpyvevaeg.supabase.co/functions/v1/extension-api?brand=RMIASIN` |
| `CELESTIAL` | `celestial_live_` | `celestial_test_` | `CELESTIAL_APP_` | `https://axabpwxfvqsjpyvevaeg.supabase.co/functions/v1/extension-api?brand=CELESTIAL` |

- Default portal URL: `https://rmiasin.raltecalv.com` (`OFFICIAL_PORTAL_URL`).
- Both branded App IDs (`RALTECALV_APP_...`) and row UUIDs resolve identically without `22P02` cast errors.
- `RmasinClient` infers default brand from `appId`; `RmasinServer` infers it from `apiKey` (falling back to `appId`) and throws if explicit prefixes conflict.

## Transport & CORS design

- **Browser (`RmasinClient`)**: Sends standard `Content-Type: application/json` requests with `app_id` and `sdk_version` in the JSON body (no custom HTTP headers) so browser origins never hit CORS preflight blocks. Never pass `apiKey` in browser code.
- **Server (`RmasinServer`)**: Sends `x-rmiasin-app-id`, `x-rmiasin-api-key`, and `x-rmiasin-sdk-version` plus JSON body fields. The gateway CORS policy also allows these headers.

## RSID format & `@username` resolution

- **Supported RSID Prefixes (`validateRsidFormat`)**:
  - Dynamic class prefixes (`^RA[CNIASG][0-9]`): `RAI0`–`RAI9` (Institutions), `RAC0`–`RAC9` (Citizens), `RAN*` (NPCs), `RAA*` (Assets), `RAS*` (Systems), `RAG*` (AI Agents).
  - Legacy prefixes: `RAL`, `RMI`, `CEL`.
  - Total canonical length is **16 characters** (`XXXX-XXXX-XXXX-XXXX` in display form), with a strict Crockford Base32 body (`0-9`, `A-Z` excluding `I`, `L`, `O`, `U`) following the prefix.
- **Public Profile Lookup (`getPublicProfile(identifier)`)**:
  - Accepts RSIDs (display or canonical), `@username`, plain `username`, `reserved_handle`, `nickname`, `display_name`, or entity name.
  - Enforces Segment-18 privacy (`is_sealed = true` + public privacy designation) and exposes only `PUB`-marked fields.

## Key format helpers

```ts
import {
  detectAppIdBrand,
  detectKeyBrand,
  validateApiKeyFormat,
  validateRsidFormat,
} from '@rmiasin/auth-sdk';

const brand = detectKeyBrand(process.env.RMASIN_API_KEY ?? '');
const keyCheck = validateApiKeyFormat(process.env.RMASIN_API_KEY ?? '', brand);
if (!keyCheck.valid) throw new Error(keyCheck.error ?? 'Invalid API key format');

console.log(detectAppIdBrand('RALTECALV_APP_EXAMPLE')); // 'RALTECALV'
console.log(validateRsidFormat('RAI1-812D-APKV-GTD0'));  // true
```

Format validation checks syntax only; always verify live keys via `RmasinServer.verifyConnection()`.

## Package exports

### `@rmiasin/auth-sdk`
- **Client**: `RmasinClient` (`loginWithPopup`, `loginWithRedirect`, `parseRedirectParams`, `handleRedirectCallback`, `exchangeCodeForSession`, `registerPkceChallenge`, `getAuthUrl`, `getAuthUrlAsync`, `generatePkcePair`, `generatePkcePairAsync`, `generateState`, `verifyConnection`, `verifyRsid`, `getShareableProfileUrl`, `getPublicProfile`, `searchPublicProfiles`, `recordEvent`, `getMetrics`, `getSession`, `saveSession`, `isTokenExpired`, `getRemainingTtlMs`, `logout`, `getBrand`, `getBrandGateway`, `getAppId`, `getStoragePrefix`)
- **Constants**: `SDK_VERSION` (`'5.1.0'`), `PROTOCOL_VERSION` (`'5.1.0'`), `OFFICIAL_PORTAL_URL`, `DEFAULT_PORTAL_URL`, `DEFAULT_API_URL`, `SESSION_CHANGED_EVENT`, `UUID_REGEX`, `SOVEREIGN_GATEWAYS`, `SOVEREIGN_CONSENT_SCOPES`, `DATABASE_SCHEMAS`, `INTEGRATION_GUIDE`
- **Helpers**: `validateRsidFormat`, `validateApiKeyFormat`, `detectKeyBrand`, `detectKeyBrandOrNull`, `detectAppIdBrand`, `detectAppIdBrandOrNull`, `buildRegisteredAppsPublicRestFilter`, `isUuidString`, `normalizeEpochMs`, `resolveSessionExpiresAtMs`, `prepareForAppDatabase`, `sha256BytesSync`, `sha256HexSync`, `toBase64Url`, `fetchWithTimeout`
- **Types**: `RmasinConfig`, `RmasinAuthResponse`, `RmasinIdentityClaims`, `RmasinAppStoredUser`, `PublicIdentityRecord`, `PublicSearchResponse`, `ConsentScope`, `StandardConsentScope`, `SovereignConsentScopeMeta`, `SovereignBrand`, `SovereignApiKeyType`, `BrandGatewayConfig`, `ConnectionVerificationResult`, `TelemetryEventPayload`, `AppTelemetryMetrics`, `LoginOptions`

### `@rmiasin/auth-sdk/react`
- `RmasinAuthProvider`, `RmasinLoginButton`, `useRmasinAuth`, plus `RmasinClient`, `SDK_VERSION`, `SOVEREIGN_GATEWAYS`, `SOVEREIGN_CONSENT_SCOPES`, `DATABASE_SCHEMAS`, `INTEGRATION_GUIDE`, `prepareForAppDatabase`, `validateRsidFormat`, `resolveSessionExpiresAtMs`, `SESSION_CHANGED_EVENT`, and associated types.

### `@rmiasin/auth-sdk/node`
- `RmasinServer`, `SDK_VERSION`, `DEFAULT_PORTAL_URL`, `DEFAULT_API_URL`, `VerifyTokenResult`, `RmasinMiddlewareUser`, `RmasinAuthenticatedRequest`, `RmasinServerConfig`, plus shared constants, helpers, and core types.

## All 20 consent scopes (`SOVEREIGN_CONSENT_SCOPES`)

- **Core (8)**: `identity.rsid_only`, `identity.class_only`, `trust_tier.read`, `entity.status`, `lifecycle.status_read`, `biometric.status_read`, `contact.email_only`, `geography.country_only`
- **Profile (5)**: `profile.identity.read`, `profile.origin.read`, `profile.preferences.read`, `profile.contacts.read`, `profile.affiliations.read`
- **Auxiliary (7)**: `profile.pearlmind.read`, `profile.security.read`, `citizen_profile.read`, `rchain.address.derive`, `telemetry.events.write`, `enclave.proof.verify`, `interop.federation_session`

Request only the minimum scopes needed and enforce `verification.scopes` (or `rmasin.middleware(requiredScopes)`) on protected routes.
