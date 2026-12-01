/**
 * @rmiasin/auth-sdk — Core Browser & Universal SDK
 * Official SDK for "Log In with RMASIN" sovereign identity authentication.
 * Schema Version 0300 · Raltécalv Sovereign Foundation
 *
 * ⚠️ PROTOCOL INVARIANT & SECURITY ENFORCEMENT:
 * This SDK is strictly an Authentication and Authorization (Single Sign-On / SSO) client.
 * By protocol design, this SDK CANNOT create, mint, forge, issue, or register RMIASIN identities.
 * Identity registration is exclusively governed by the sovereign enclave and foundation adjudicators.
 *
 * 💾 APPLICATION DATABASE SEPARATION:
 * The sovereign RMIASIN registry does NOT store or manage consumer application user tables.
 * Applications integrating this SDK are responsible for storing fetched user credentials
 * (identity_id, rsid_display, trust_tier, session token) in their OWN separate database
 * (e.g. PostgreSQL, Supabase, MySQL, MongoDB, SQLite).
 */

export const SDK_VERSION = '5.1.0';
export const PROTOCOL_VERSION = '5.1.0';
export const OFFICIAL_PORTAL_URL = 'https://rmiasin.raltecalv.com';
export const SESSION_CHANGED_EVENT = 'rmiasin:session-changed';
export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuidString(value: string): boolean {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

export function buildRegisteredAppsPublicRestFilter(appId: string): string {
  const clean = appId.trim();
  const encoded = encodeURIComponent(clean);
  if (isUuidString(clean)) {
    return `or=(id.eq.${encoded},app_id.eq.${encoded},client_id.eq.${encoded})`;
  }
  return `or=(app_id.eq.${encoded},client_id.eq.${encoded})`;
}

export type SovereignBrand = 'RALTECALV' | 'RMIASIN' | 'CELESTIAL';

export type SovereignApiKeyType =
  | 'RALTECALV_LIVE'
  | 'RMIASIN_LIVE'
  | 'CELESTIAL_LIVE'
  | 'RALTECALV_TEST'
  | 'RMIASIN_TEST'
  | 'CELESTIAL_TEST';

/**
 * Dedicated Gateway and URL configuration per Sovereign Brand.
 * Each of the 3 API Secret Key types operates with its own brand namespace,
 * key prefix, and dedicated extension API gateway endpoint.
 */
export interface BrandGatewayConfig {
  brand: SovereignBrand;
  name: string;
  apiUrl: string;
  portalUrl: string;
  keyPrefix: string;
  testKeyPrefix: string;
  appIdPrefix: string;
  description: string;
}

export const SOVEREIGN_GATEWAYS: Record<SovereignBrand, BrandGatewayConfig> = {
  RALTECALV: {
    brand: 'RALTECALV',
    name: 'Raltécalv Sovereign Enclave Suite',
    apiUrl: 'https://axabpwxfvqsjpyvevaeg.supabase.co/functions/v1/extension-api?brand=RALTECALV',
    portalUrl: 'https://rmiasin.raltecalv.com',
    keyPrefix: 'raltecalv_live_',
    testKeyPrefix: 'raltecalv_test_',
    appIdPrefix: 'RALTECALV_APP_',
    description:
      'Primary institutional foundation gateway for sovereign institutional, enterprise, and asset applications.',
  },
  RMIASIN: {
    brand: 'RMIASIN',
    name: 'RMIASIN Sovereign Civil Registry',
    apiUrl: 'https://axabpwxfvqsjpyvevaeg.supabase.co/functions/v1/extension-api?brand=RMIASIN',
    portalUrl: 'https://rmiasin.raltecalv.com',
    keyPrefix: 'rmiasin_live_',
    testKeyPrefix: 'rmiasin_test_',
    appIdPrefix: 'RMIASIN_APP_',
    description:
      'Sovereign civil identity registry gateway for individual citizens, identity verification, and public verifiers.',
  },
  CELESTIAL: {
    brand: 'CELESTIAL',
    name: 'Celestial Sovereign Allied & Interoperability Gateway',
    apiUrl: 'https://axabpwxfvqsjpyvevaeg.supabase.co/functions/v1/extension-api?brand=CELESTIAL',
    portalUrl: 'https://rmiasin.raltecalv.com',
    keyPrefix: 'celestial_live_',
    testKeyPrefix: 'celestial_test_',
    appIdPrefix: 'CELESTIAL_APP_',
    description: 'Cross-realm interoperability and allied external system authentication gateway.',
  },
};

/**
 * Returns the Sovereign Brand matching a recognized API key prefix, or null if unrecognized.
 */
export function detectKeyBrandOrNull(apiKey: string): SovereignBrand | null {
  if (!apiKey || typeof apiKey !== 'string') return null;
  const clean = apiKey.trim().toLowerCase();
  if (clean.startsWith('raltecalv_')) return 'RALTECALV';
  if (clean.startsWith('rmiasin_')) return 'RMIASIN';
  if (clean.startsWith('celestial_')) return 'CELESTIAL';
  return null;
}

/**
 * Automatically detects the Sovereign Brand from an API Secret Key's prefix.
 */
export function detectKeyBrand(apiKey: string): SovereignBrand {
  return detectKeyBrandOrNull(apiKey) ?? 'RALTECALV';
}

/**
 * Returns the Sovereign Brand matching a recognized App ID prefix, or null if unrecognized.
 */
export function detectAppIdBrandOrNull(appId: string): SovereignBrand | null {
  if (!appId || typeof appId !== 'string') return null;
  const clean = appId.trim().toUpperCase();
  if (clean.startsWith('RMIASIN_APP_') || clean.startsWith('RMIASIN-APP-') || clean.startsWith('RMIASIN')) {
    return 'RMIASIN';
  }
  if (clean.startsWith('CELESTIAL_APP_') || clean.startsWith('CELESTIAL-APP-') || clean.startsWith('CELESTIAL')) {
    return 'CELESTIAL';
  }
  if (clean.startsWith('RALTECALV_APP_') || clean.startsWith('RALTECALV-APP-') || clean.startsWith('RALTECALV')) {
    return 'RALTECALV';
  }
  return null;
}

/**
 * Automatically detects the Sovereign Brand from an App ID prefix.
 */
export function detectAppIdBrand(appId: string): SovereignBrand {
  return detectAppIdBrandOrNull(appId) ?? 'RALTECALV';
}

/**
 * Validates the format and brand namespace of any presented sovereign API key.
 */
export function validateApiKeyFormat(
  apiKey: string,
  expectedBrand?: SovereignBrand
): { valid: boolean; brand: SovereignBrand; keyType: SovereignApiKeyType; prefix: string; error?: string } {
  if (!apiKey || typeof apiKey !== 'string') {
    return {
      valid: false,
      brand: 'RALTECALV',
      keyType: 'RALTECALV_LIVE',
      prefix: '',
      error: 'API key string is required',
    };
  }

  const clean = apiKey.trim();
  let brand: SovereignBrand = 'RALTECALV';
  let keyType: SovereignApiKeyType = 'RALTECALV_LIVE';
  let prefix = '';

  if (clean.startsWith('raltecalv_live_')) {
    brand = 'RALTECALV';
    keyType = 'RALTECALV_LIVE';
    prefix = 'raltecalv_live_';
  } else if (clean.startsWith('raltecalv_test_')) {
    brand = 'RALTECALV';
    keyType = 'RALTECALV_TEST';
    prefix = 'raltecalv_test_';
  } else if (clean.startsWith('rmiasin_live_')) {
    brand = 'RMIASIN';
    keyType = 'RMIASIN_LIVE';
    prefix = 'rmiasin_live_';
  } else if (clean.startsWith('rmiasin_test_')) {
    brand = 'RMIASIN';
    keyType = 'RMIASIN_TEST';
    prefix = 'rmiasin_test_';
  } else if (clean.startsWith('celestial_live_')) {
    brand = 'CELESTIAL';
    keyType = 'CELESTIAL_LIVE';
    prefix = 'celestial_live_';
  } else if (clean.startsWith('celestial_test_')) {
    brand = 'CELESTIAL';
    keyType = 'CELESTIAL_TEST';
    prefix = 'celestial_test_';
  } else {
    return {
      valid: false,
      brand: 'RALTECALV',
      keyType: 'RALTECALV_LIVE',
      prefix: '',
      error: `Unrecognized API key prefix. Must begin with raltecalv_live_, rmiasin_live_, or celestial_live_.`,
    };
  }

  if (clean.length < 32) {
    return {
      valid: false,
      brand,
      keyType,
      prefix,
      error: 'API key is too short. Expected at least 32 characters of cryptographic entropy.',
    };
  }

  if (expectedBrand && brand !== expectedBrand) {
    return {
      valid: false,
      brand,
      keyType,
      prefix,
      error: `Key brand mismatch: presented ${brand} key but expected ${expectedBrand}.`,
    };
  }

  return { valid: true, brand, keyType, prefix };
}

/**
 * Result returned when verifying gateway and database connection.
 */
export interface ConnectionVerificationResult {
  connected: boolean;
  status: 'OPERATIONAL' | 'DEGRADED' | 'FAILED' | string;
  brand: SovereignBrand;
  app_id: string;
  app_name?: string;
  connection_tier?: string;
  review_status?: string;
  database_connected: boolean;
  key_valid: boolean;
  key_brand?: SovereignBrand;
  key_prefix?: string;
  enclave_status?: string;
  requested_scopes?: string[];
  server_timestamp?: string;
  latency_ms: number;
  gateway_url: string;
  error?: string;
  error_code?: string;
}

export type StandardConsentScope =
  | 'identity.rsid_only'
  | 'identity.class_only'
  | 'trust_tier.read'
  | 'entity.status'
  | 'lifecycle.status_read'
  | 'biometric.status_read'
  | 'profile.identity.read'
  | 'contact.email_only'
  | 'geography.country_only'
  | 'profile.origin.read'
  | 'profile.preferences.read'
  | 'profile.contacts.read'
  | 'profile.affiliations.read'
  | 'profile.pearlmind.read'
  | 'profile.security.read'
  | 'citizen_profile.read'
  | 'rchain.address.derive'
  | 'telemetry.events.write'
  | 'enclave.proof.verify'
  | 'interop.federation_session';

export type ConsentScope = StandardConsentScope | string;

export interface SovereignConsentScopeMeta {
  code: StandardConsentScope;
  description: string;
  category: 'core' | 'profile' | 'auxiliary';
}

export const SOVEREIGN_CONSENT_SCOPES: SovereignConsentScopeMeta[] = [
  { code: 'identity.rsid_only', description: 'Read public sovereign RSID only', category: 'core' },
  { code: 'identity.class_only', description: 'Read entity identity class designation', category: 'core' },
  { code: 'trust_tier.read', description: 'Read cryptographic verification trust tier', category: 'core' },
  { code: 'entity.status', description: 'Read active lifecycle status and entity classification', category: 'core' },
  { code: 'lifecycle.status_read', description: 'Read current lifecycle status', category: 'core' },
  { code: 'biometric.status_read', description: 'Read biometric verification status', category: 'core' },
  { code: 'profile.identity.read', description: 'Read authenticated identity profile information', category: 'profile' },
  { code: 'contact.email_only', description: 'Read sovereign email routing endpoint', category: 'core' },
  { code: 'geography.country_only', description: 'Read sovereign jurisdiction of operation', category: 'core' },
  { code: 'profile.origin.read', description: 'Read origin entity metadata and genesis timestamp', category: 'profile' },
  { code: 'profile.preferences.read', description: 'Read preferences and regional locale settings', category: 'profile' },
  { code: 'profile.contacts.read', description: 'Read verified communication channels', category: 'profile' },
  { code: 'profile.affiliations.read', description: 'Read verified institutional memberships', category: 'profile' },
  { code: 'profile.pearlmind.read', description: 'Read PearlMind handle, created characters, and multiverse dossier', category: 'auxiliary' },
  { code: 'profile.security.read', description: 'Read cryptographic public key fingerprint and security posture', category: 'auxiliary' },
  { code: 'citizen_profile.read', description: 'Read Citizen Profile public and consented attributes', category: 'auxiliary' },
  { code: 'rchain.address.derive', description: 'Derive deterministic RChain wallet address bindings', category: 'auxiliary' },
  { code: 'telemetry.events.write', description: 'Write signed verification telemetry events', category: 'auxiliary' },
  { code: 'enclave.proof.verify', description: 'Verify zero-knowledge enclave and PKCE proofs', category: 'auxiliary' },
  { code: 'interop.federation_session', description: 'Access cross-system federation interoperability claims', category: 'auxiliary' },
];

export interface PublicIdentityRecord {
  found?: boolean;
  identity_id: string;
  rsid_display: string | null;
  rsid_canonical: string | null;
  identity_class: string;
  identity_subclass?: string | null;
  trust_tier: string;
  lifecycle_status: string;
  is_sealed?: boolean;
  schema_version?: string;
  operational_layer?: string | null;
  universe_designation?: string | null;
  created_at?: string | null;
  reserved_handle?: string | null;
  username?: string | null;
  nickname?: string | null;
  display_name?: string | null;
  bio?: string | null;
  description?: string | null;
  public_profile: Record<string, unknown>;
}

export interface PublicSearchResponse {
  query: string;
  identity_class: string | null;
  count: number;
  results: PublicIdentityRecord[];
}

export interface RmasinConfig {
  /** Registered App ID (UUID or branded string e.g. RALTECALV_APP_IDEAROT_5E8D) */
  appId: string;
  /** Sovereign Brand ecosystem ('RALTECALV' | 'RMIASIN' | 'CELESTIAL') */
  brand?: SovereignBrand;
  /** Optional Portal Origin (defaults to official sovereign portal: https://rmiasin.raltecalv.com) */
  portalUrl?: string;
  /** Optional API Gateway Origin (defaults to brand's specific gateway URL) */
  apiUrl?: string;
  /** Redirect URI registered for the application */
  redirectUri?: string;
  /** Default requested scopes */
  scopes?: ConsentScope[];
  /** Storage key prefix for sessions (defaults cleanly per appId) */
  storagePrefix?: string;
}

export interface RmasinIdentityClaims {
  /** Immutable sovereign identity identifier */
  identity_id: string;
  /** Formatted Crockford Base32 RSID display string (e.g. RAL-7K2M-9XQP-4481) */
  rsid_display: string;
  /** Canonical Crockford Base32 RSID string (e.g. RAL7K2M9XQP4481) */
  rsid_canonical: string;
  /** Sovereign Identity Class */
  identity_class:
    | 'CITIZEN'
    | 'INDIVIDUAL'
    | 'INSTITUTION'
    | 'ASSET'
    | 'DEVICE'
    | 'NPC'
    | 'NONPLAYABLECHARACTER'
    | 'SYSTEM'
    | 'AI_AGENT'
    | 'AIAGENT'
    | string;
  /** Sovereign Identity Subclass when entity.status or profile.origin.read granted */
  identity_subclass?: string;
  /** Active lifecycle status when entity.status or lifecycle.status_read granted */
  lifecycle_status?: string;
  /** Biometric verification status when biometric.status_read granted */
  biometric_status?: string;
  /** Verified Trust Tier */
  trust_tier: 'TIER_1' | 'TIER_2' | 'TIER_3' | 'TIER_4' | 'TIERONE' | 'TIERTWO' | 'TIERTHREE' | 'TIERFOUR' | string;
  /** Brand authority associated with the verification */
  brand?: SovereignBrand;
  /** Application ID authenticated against */
  app_id?: string;
  /** Optional sovereign country or nation of operation */
  nation_of_operation?: string;
  /** Optional sovereign registration jurisdiction */
  registration_jurisdiction?: string;
  /** Primary contact email if requested and consented */
  contact_email?: string | null;
  /** Claimed or reserved sovereign @handle */
  reserved_handle?: string | null;
  /** Visible username when PUB or profile.identity.read granted */
  username?: string | null;
  /** Visible nickname / display handle alias */
  nickname?: string | null;
  /** Visible display name */
  display_name?: string | null;
  /** Visible bio summary */
  bio?: string | null;
  /** Visible detailed description */
  description?: string | null;
  /** Origin entity metadata and genesis timestamp when profile.origin.read granted */
  origin?: Record<string, unknown>;
  /** Genesis creation timestamp */
  created_at?: string;
  /** Strictly PUB-visible profile fields across any entity class */
  public_profile?: Record<string, unknown>;
  /** Public + consent-scoped claims for CITIZEN entities */
  citizen_profile?: Record<string, unknown>;
  /** Public + consent-scoped claims for INSTITUTION / ASSET / AIAGENT / NPC / SYSTEM entities */
  entity_profile?: Record<string, unknown>;
  /** Whether the Crockford Base32 checksum was verified by the enclave */
  checksum_verified: boolean;
  /** Unix timestamp in milliseconds when verification was issued */
  issued_at: number;
  /** Unix timestamp in milliseconds when verification expires */
  expires_at: number;
}

export interface RmasinAuthResponse {
  /** Primary consent token identifier (alias matching backend verifyConsentToken) */
  consent_token_id: string;
  /** Sovereign Bearer / consent authentication token */
  token: string;
  /** Cryptographic sovereign identity claims */
  identity: RmasinIdentityClaims;
  /** List of scopes granted by the user */
  scopes: ConsentScope[];
  /** Ecosystem brand */
  brand?: SovereignBrand;
  /** Authenticated application ID */
  app_id?: string;
  /** Token lifespan in seconds */
  expires_in: number;
}

/**
 * Standard user model for storage in external application databases.
 * Application developers must store fetched user credentials in their OWN
 * database (PostgreSQL, Supabase, SQLite, MongoDB, etc.), isolated from the
 * sovereign RMIASIN registry.
 */
export interface RmasinAppStoredUser {
  /** Sovereign RMIASIN internal identity ID */
  rmiasin_identity_id: string;
  /** Formatted Crockford Base32 RSID display string (e.g. RAL-7K2M-9XQP-4481) */
  rsid_display: string;
  /** Canonical Crockford Base32 RSID string (e.g. RAL7K2M9XQP4481) */
  rsid_canonical: string;
  /** Verified Trust Tier (TIER_1 | TIER_2 | TIER_3 | TIER_4) */
  trust_tier: string;
  /** Identity class (CITIZEN | INSTITUTION | ASSET | AIAGENT | NONPLAYABLECHARACTER | SYSTEM) */
  identity_class: string;
  /** Identity subclass when available */
  identity_subclass?: string;
  /** Lifecycle status when entity.status granted */
  lifecycle_status?: string;
  /** Active session/consent token issued for the app */
  session_token: string;
  /** Consent token reference ID */
  consent_token_id?: string;
  /** Brand ecosystem */
  brand?: string;
  /** Application ID */
  app_id?: string;
  /** Scopes granted by the user to this application */
  granted_scopes: string[];
  /** Optional email if requested and consented */
  contact_email?: string | null;
  /** Optional sovereign country/nation of operation */
  nation_of_operation?: string;
  /** Public or consented username / handle */
  username?: string | null;
  /** Public or consented nickname */
  nickname?: string | null;
  /** Public or consented display name */
  display_name?: string | null;
  /** Public or consented bio */
  bio?: string | null;
  /** Public or consented description */
  description?: string | null;
  /** Visibility-filtered public profile fields */
  public_profile?: Record<string, unknown>;
  /** Consent-scoped citizen profile fields */
  citizen_profile?: Record<string, unknown>;
  /** Consent-scoped entity profile fields */
  entity_profile?: Record<string, unknown>;
  /** Timestamp when user credentials were authenticated and stored */
  authenticated_at: string;
  /** Expiration timestamp of the authentication grant */
  expires_at: string;
}

export interface TelemetryEventPayload {
  app_id?: string;
  appId?: string;
  event:
    | 'SDK_TOKEN_VERIFIED'
    | 'CONSENT_GRANTED'
    | 'APP_SESSION_REFRESHED'
    | 'FAILED_VALIDATION'
    | 'API_RATE_LIMIT_CHECK'
    | 'SDK_PLAYGROUND_AUTH_TEST'
    | string;
  status: 'SUCCESS' | 'FAILED' | 'CHALLENGE' | 'RATE_LIMITED' | string;
  rsid?: string;
  latency_ms?: number;
  metadata?: Record<string, unknown>;
}

export interface AppTelemetryMetrics {
  app_id: string;
  brand?: string;
  total_authentications: number;
  active_grants: number;
  avg_response_time_ms: number;
  failed_validations: number;
  verified_integrity_rate: number;
  recent_events?: Array<{
    event: string;
    status: string;
    rsid: string;
    time: string;
    timestamp?: number;
    latency_ms?: number;
    metadata?: Record<string, unknown>;
  }>;
  events?: Array<Record<string, unknown>>;
}

export interface LoginOptions {
  scopes?: ConsentScope[];
  redirectUri?: string;
  state?: string;
  brand?: SovereignBrand;
  prompt?: 'consent' | 'select_account';
  popup?: boolean;
  popupWidth?: number;
  popupHeight?: number;
  /** Timeout in milliseconds before rejecting unanswered popup login (default: 300000 ms) */
  timeoutMs?: number;
}

export const DEFAULT_PORTAL_URL = 'https://rmiasin.raltecalv.com';
export const DEFAULT_API_URL = 'https://axabpwxfvqsjpyvevaeg.supabase.co/functions/v1/extension-api';
const DEFAULT_FETCH_TIMEOUT_MS = 10_000;

// ── Shared Cryptographic & Timestamp Helpers ─────────────────────────────────

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

/**
 * Pure TypeScript synchronous RFC 6234 SHA-256 digest helper so synchronous S256
 * PKCE challenges never stall window.open() user-gesture call stacks.
 */
export function sha256BytesSync(data: Uint8Array): Uint8Array {
  const bitLen = data.length * 8;
  const paddedLen = Math.ceil((data.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(data);
  padded[data.length] = 0x80;

  const view = new DataView(padded.buffer);
  const highBits = Math.floor(bitLen / 0x100000000);
  const lowBits = bitLen >>> 0;
  view.setUint32(paddedLen - 8, highBits, false);
  view.setUint32(paddedLen - 4, lowBits, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 =
        ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^
        ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^
        (w[i - 15] >>> 3);
      const s1 =
        ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^
        ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^
        (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, h0, false);
  outView.setUint32(4, h1, false);
  outView.setUint32(8, h2, false);
  outView.setUint32(12, h3, false);
  outView.setUint32(16, h4, false);
  outView.setUint32(20, h5, false);
  outView.setUint32(24, h6, false);
  outView.setUint32(28, h7, false);
  return out;
}

export function sha256HexSync(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const digest = sha256BytesSync(bytes);
  return Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  if (typeof btoa === 'function') {
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  const Buf = (globalThis as { Buffer?: { from: (arr: Uint8Array) => { toString: (enc: string) => string } } }).Buffer;
  if (Buf) {
    return Buf.from(bytes).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  throw new Error('[RMASIN SDK] No Base64 encoder available in this runtime.');
}

function getRandomBytes(length: number): Uint8Array {
  const array = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(array);
    return array;
  }
  throw new Error('[RMASIN SDK] Cryptographically secure random generator (crypto.getRandomValues) is unavailable.');
}

/**
 * Shared fetch wrapper enforcing a 10-second timeout so stalled gateways cannot hang routes.
 */
export async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = DEFAULT_FETCH_TIMEOUT_MS
): Promise<Response> {
  if (init.signal) {
    return fetch(url, init);
  }
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    return fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  }
  if (typeof AbortController !== 'undefined') {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }
  return fetch(url, init);
}

/**
 * Normalizes any numeric timestamp (Unix seconds or milliseconds, including 0) or ISO-8601 date string
 * into epoch milliseconds. Returns null if unparseable or unset.
 */
export function normalizeEpochMs(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) {
    return raw < 1e12 ? raw * 1000 : raw;
  }
  if (typeof raw === 'string' && raw.trim()) {
    const asNum = Number(raw);
    if (Number.isFinite(asNum) && asNum >= 0) {
      return asNum < 1e12 ? asNum * 1000 : asNum;
    }
    const parsed = Date.parse(raw);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      return parsed;
    }
  }
  return null;
}

/**
 * Resolves the authoritative expiration timestamp (epoch ms) for an RmasinAuthResponse,
 * handling ms, Unix seconds, zero timestamps, ISO-8601 strings, and `expires_in` + `issued_at` fallbacks.
 */
export function resolveSessionExpiresAtMs(session: Partial<RmasinAuthResponse> | null | undefined): number | null {
  if (!session || typeof session !== 'object') return null;

  const directExpires = normalizeEpochMs(session.identity?.expires_at);
  if (directExpires !== null) {
    return directExpires;
  }

  if (typeof session.expires_in === 'number' && Number.isFinite(session.expires_in)) {
    const issuedAt = normalizeEpochMs(session.identity?.issued_at) ?? Date.now();
    return issuedAt + session.expires_in * 1000;
  }

  return null;
}

/**
 * Helper to prepare credentials fetched from RMASIN for persistence in your application's database.
 * The sovereign RMIASIN registry does not host your app's user records; you must save this payload
 * to your application's user table (e.g. db.users.upsert(...)).
 */
export function prepareForAppDatabase(auth: RmasinAuthResponse): RmasinAppStoredUser {
  const issuedMs = normalizeEpochMs(auth.identity?.issued_at) ?? Date.now();
  const fallbackExpiresIn =
    typeof auth.expires_in === 'number' && Number.isFinite(auth.expires_in)
      ? auth.expires_in
      : 2_592_000;
  const expiresMs = resolveSessionExpiresAtMs(auth) ?? issuedMs + fallbackExpiresIn * 1000;
  const primaryTokenId = auth.consent_token_id || auth.token;
  return {
    rmiasin_identity_id: auth.identity.identity_id,
    rsid_display: auth.identity.rsid_display,
    rsid_canonical: auth.identity.rsid_canonical,
    trust_tier: auth.identity.trust_tier,
    identity_class: auth.identity.identity_class,
    identity_subclass: auth.identity.identity_subclass,
    lifecycle_status: auth.identity.lifecycle_status,
    session_token: auth.token || primaryTokenId,
    consent_token_id: primaryTokenId,
    brand: auth.brand || auth.identity.brand || 'RALTECALV',
    app_id: auth.app_id || auth.identity.app_id,
    granted_scopes: auth.scopes,
    contact_email: auth.identity.contact_email ?? null,
    nation_of_operation: auth.identity.nation_of_operation,
    username: auth.identity.username ?? auth.identity.reserved_handle ?? null,
    nickname: auth.identity.nickname ?? auth.identity.display_name ?? null,
    display_name: auth.identity.display_name ?? null,
    bio: auth.identity.bio ?? null,
    description: auth.identity.description ?? null,
    public_profile: auth.identity.public_profile,
    citizen_profile: auth.identity.citizen_profile,
    entity_profile: auth.identity.entity_profile,
    authenticated_at: new Date(issuedMs).toISOString(),
    expires_at: new Date(expiresMs).toISOString(),
  };
}

// ── Safe Storage Fallback Layer (for strict iframes / private browsing) ──────

const memoryLocalStorage = new Map<string, string>();
const memorySessionStorage = new Map<string, string>();

function safeLocalGet(key: string): string | null {
  try {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(key);
    }
  } catch {
    /* ignore SecurityError in restricted contexts */
  }
  return memoryLocalStorage.get(key) ?? null;
}

function safeLocalSet(key: string, value: string): void {
  memoryLocalStorage.set(key, value);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, value);
    }
  } catch {
    /* ignore SecurityError */
  }
}

function safeLocalRemove(key: string): void {
  memoryLocalStorage.delete(key);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(key);
    }
  } catch {
    /* ignore SecurityError */
  }
}

function safeSessionGet(key: string): string | null {
  try {
    if (typeof sessionStorage !== 'undefined') {
      const val = sessionStorage.getItem(key);
      if (val !== null) return val;
    }
  } catch {
    /* ignore SecurityError */
  }
  return memorySessionStorage.get(key) ?? null;
}

function safeSessionSet(key: string, value: string): void {
  memorySessionStorage.set(key, value);
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(key, value);
    }
  } catch {
    /* ignore SecurityError */
  }
}

function safeSessionRemove(key: string): void {
  memorySessionStorage.delete(key);
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(key);
    }
  } catch {
    /* ignore SecurityError */
  }
}

const redirectCallbackCache = new Map<string, Promise<RmasinAuthResponse | null>>();

function clearRedirectCallbackCacheForPrefix(storagePrefix: string): void {
  const prefix = `${storagePrefix}::`;
  for (const key of Array.from(redirectCallbackCache.keys())) {
    if (key.startsWith(prefix)) {
      redirectCallbackCache.delete(key);
    }
  }
}

export class RmasinClient {
  private config: Required<RmasinConfig>;

  constructor(config: RmasinConfig) {
    if (!config.appId) {
      throw new Error('[RMASIN SDK] appId is required. Obtain one at the RMIASIN Extension Portal.');
    }

    const defaultBrand: SovereignBrand = config.brand
      ? config.brand
      : detectAppIdBrand(config.appId);

    const gateway = SOVEREIGN_GATEWAYS[defaultBrand] || SOVEREIGN_GATEWAYS.RALTECALV;

    this.config = {
      appId: config.appId,
      brand: defaultBrand,
      portalUrl: (config.portalUrl || gateway.portalUrl).replace(/\/+$/, ''),
      apiUrl: (config.apiUrl || gateway.apiUrl).replace(/\/+$/, ''),
      redirectUri: config.redirectUri || (typeof window !== 'undefined' ? window.location.origin : ''),
      scopes: config.scopes || ['identity.rsid_only', 'trust_tier.read'],
      storagePrefix: config.storagePrefix || `rmiasin_auth_${config.appId}`,
    };
  }

  public getBrandGateway(): BrandGatewayConfig {
    return SOVEREIGN_GATEWAYS[this.config.brand] || SOVEREIGN_GATEWAYS.RALTECALV;
  }

  public getBrand(): SovereignBrand {
    return this.config.brand;
  }

  public getAppId(): string {
    return this.config.appId;
  }

  public getStoragePrefix(): string {
    return this.config.storagePrefix;
  }

  /**
   * Generates a cryptographic PKCE verifier and RFC 7636 S256 challenge synchronously.
   */
  public generatePkcePair(): { verifier: string; challenge: string } {
    const verifier = toBase64Url(getRandomBytes(32));
    const challengeBytes = sha256BytesSync(new TextEncoder().encode(verifier));
    const challenge = toBase64Url(challengeBytes);
    return { verifier, challenge };
  }

  /**
   * Asynchronous PKCE pair generator using Web Crypto crypto.subtle.digest('SHA-256').
   */
  public async generatePkcePairAsync(): Promise<{ verifier: string; challenge: string }> {
    const verifier = toBase64Url(getRandomBytes(32));
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.digest === 'function') {
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
      return { verifier, challenge: toBase64Url(new Uint8Array(digest)) };
    }
    const challengeBytes = sha256BytesSync(new TextEncoder().encode(verifier));
    return { verifier, challenge: toBase64Url(challengeBytes) };
  }

  /**
   * Generates cryptographically random OAuth state using Web Crypto.
   */
  public generateState(): string {
    return toBase64Url(getRandomBytes(24));
  }

  /**
   * Constructs the Sovereign Authentication URL for RMASIN with S256 PKCE challenge.
   */
  public getAuthUrl(options?: LoginOptions): { url: string; state: string; verifier: string; challenge: string } {
    const { verifier, challenge } = this.generatePkcePair();
    const state = options?.state || this.generateState();
    const scopes = (options?.scopes || this.config.scopes).join(' ');
    const redirectUri = options?.redirectUri || this.config.redirectUri;
    const brand = options?.brand || this.config.brand;

    const params = new URLSearchParams({
      client_id: this.config.appId,
      app_id: this.config.appId,
      brand,
      response_type: 'code',
      scope: scopes,
      redirect_uri: redirectUri,
      state,
      code_challenge: challenge,
      code_challenge_method: 'S256',
      source: 'rmiasin_sdk',
      sdk_version: SDK_VERSION,
    });

    if (options?.prompt) {
      params.set('prompt', options.prompt);
    }

    const url = `${this.config.portalUrl}/consent?${params.toString()}`;
    return { url, state, verifier, challenge };
  }

  /**
   * Async variant using Web Crypto subtle.digest for PKCE challenge derivation.
   */
  public async getAuthUrlAsync(
    options?: LoginOptions
  ): Promise<{ url: string; state: string; verifier: string; challenge: string }> {
    const { verifier, challenge } = await this.generatePkcePairAsync();
    const state = options?.state || this.generateState();
    const scopes = (options?.scopes || this.config.scopes).join(' ');
    const redirectUri = options?.redirectUri || this.config.redirectUri;
    const brand = options?.brand || this.config.brand;

    const params = new URLSearchParams({
      client_id: this.config.appId,
      app_id: this.config.appId,
      brand,
      response_type: 'code',
      scope: scopes,
      redirect_uri: redirectUri,
      state,
      code_challenge: challenge,
      code_challenge_method: 'S256',
      source: 'rmiasin_sdk',
      sdk_version: SDK_VERSION,
    });

    if (options?.prompt) {
      params.set('prompt', options.prompt);
    }

    const url = `${this.config.portalUrl}/consent?${params.toString()}`;
    return { url, state, verifier, challenge };
  }

  /**
   * Registers the S256 PKCE challenge with the enclave gateway so server-side code exchange can verify it.
   */
  public async registerPkceChallenge(state: string, challenge: string, redirectUri?: string): Promise<boolean> {
    if (!state || !challenge) return false;
    try {
      const response = await fetchWithTimeout(this.config.apiUrl, {
        method: 'POST',
        keepalive: true,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'register_pkce',
          app_id: this.config.appId,
          state,
          code_challenge: challenge,
          redirect_uri: redirectUri || this.config.redirectUri,
          sdk_version: SDK_VERSION,
        }),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  /**
   * Initiate "Log In with RMASIN" via a secure browser popup window.
   * Enforces strict portal origin checks, mandatory OAuth state equality,
   * complete listener cleanup, and configurable timeout protection.
   */
  public async loginWithPopup(options?: LoginOptions): Promise<RmasinAuthResponse> {
    if (typeof window === 'undefined') {
      throw new Error('[RMASIN SDK] loginWithPopup can only be executed in a browser environment.');
    }

    const startTime = Date.now();
    const { url, state } = this.getAuthUrl({ ...options, popup: true });
    const expectedPortalOrigin = new URL(this.config.portalUrl).origin;
    const width = options?.popupWidth || 540;
    const height = options?.popupHeight || 680;
    const left = window.screenX + (window.outerWidth - width) / 2;
    const top = window.screenY + (window.outerHeight - height) / 2;
    const timeoutMs = typeof options?.timeoutMs === 'number' && options.timeoutMs > 0 ? options.timeoutMs : 300_000;

    // Must remain synchronous inside click gesture so browsers do not block window.open()
    const popupWindow = window.open(
      url,
      'rmiasin_login_window',
      `width=${width},height=${height},left=${left},top=${top},status=no,toolbar=no,menubar=no`
    );

    if (!popupWindow) {
      throw new Error('[RMASIN SDK] Popup was blocked by browser. Please allow popups for this domain.');
    }

    return new Promise<RmasinAuthResponse>((resolve, reject) => {
      let settled = false;

      const cleanup = () => {
        window.removeEventListener('message', handleMessage);
        clearInterval(pollTimer);
        clearTimeout(timeoutTimer);
      };

      const closePopupSafely = () => {
        try {
          if (!popupWindow.closed) popupWindow.close();
        } catch {
          /* ignore cross-window close restrictions */
        }
      };

      const handleMessage = async (event: MessageEvent) => {
        if (event.origin !== expectedPortalOrigin) return;
        if (!event.data || typeof event.data !== 'object') return;

        const data = event.data as Record<string, unknown>;
        if (data.type === 'RMASIN_AUTH_SUCCESS') {
          if (!data.state || data.state !== state) {
            if (settled) return;
            settled = true;
            cleanup();
            closePopupSafely();
            reject(new Error('[RMASIN SDK] State mismatch error. Potential CSRF.'));
            return;
          }

          if (settled) return;
          settled = true;
          cleanup();
          closePopupSafely();

          const rawPayload = data.payload as RmasinAuthResponse | undefined;
          if (!rawPayload || (!rawPayload.consent_token_id && !rawPayload.token)) {
            reject(new Error('[RMASIN SDK] Consent payload did not include a valid consent token.'));
            return;
          }

          const normalized = this.normalizeAuthResponse(rawPayload);
          this.saveSession(normalized);

          const latency = Date.now() - startTime;
          await this.recordEvent({
            event: 'CONSENT_GRANTED',
            status: 'SUCCESS',
            rsid: normalized.identity?.rsid_display,
            latency_ms: latency,
            metadata: {
              brand: this.config.brand,
              mode: 'popup',
              scopes: normalized.scopes,
            },
          }).catch(() => {});

          resolve(normalized);
        } else if (data.type === 'RMASIN_AUTH_ERROR') {
          if (data.state && data.state !== state) {
            return;
          }
          if (settled) return;
          settled = true;
          cleanup();
          closePopupSafely();

          const errMessage = typeof data.error === 'string' && data.error ? data.error : 'Authentication rejected by user';
          const latency = Date.now() - startTime;
          await this.recordEvent({
            event: 'FAILED_VALIDATION',
            status: 'FAILED',
            latency_ms: latency,
            metadata: { error: errMessage },
          }).catch(() => {});

          reject(new Error(errMessage));
        }
      };

      window.addEventListener('message', handleMessage);

      const pollTimer = setInterval(() => {
        if (popupWindow.closed && !settled) {
          settled = true;
          cleanup();
          reject(new Error('[RMASIN SDK] Authentication popup was closed by user.'));
        }
      }, 500);

      const timeoutTimer = setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        closePopupSafely();
        reject(new Error(`[RMASIN SDK] Authentication timed out after ${Math.round(timeoutMs / 1000)}s.`));
      }, timeoutMs);
    });
  }

  /**
   * Redirect user to RMASIN Sovereign Consent Portal
   */
  public loginWithRedirect(options?: LoginOptions): void {
    if (typeof window === 'undefined') return;
    clearRedirectCallbackCacheForPrefix(this.config.storagePrefix);
    const { url, state, verifier, challenge } = this.getAuthUrl(options);
    const redirectUri = options?.redirectUri || this.config.redirectUri;
    safeSessionSet(`${this.config.storagePrefix}_state`, state);
    safeSessionSet(`${this.config.storagePrefix}_verifier`, verifier);
    safeSessionSet(`${this.config.storagePrefix}_redirect_uri`, redirectUri);
    void this.registerPkceChallenge(state, challenge, redirectUri);
    window.location.href = url;
  }

  /**
   * Synchronously inspects URL query parameters from an OAuth redirect without mutating storage.
   */
  public parseRedirectParams(): {
    code: string | null;
    token: string | null;
    consent_token_id: string | null;
    state: string | null;
    error: string | null;
    rsid: string | null;
    scopes: string[];
    app_id: string | null;
    brand: string | null;
  } {
    if (typeof window === 'undefined') {
      return {
        code: null,
        token: null,
        consent_token_id: null,
        state: null,
        error: null,
        rsid: null,
        scopes: [],
        app_id: null,
        brand: null,
      };
    }
    const params = new URLSearchParams(window.location.search);
    const scopeRaw = params.get('scopes') || params.get('scope') || '';
    return {
      code: params.get('code'),
      token: params.get('token'),
      consent_token_id: params.get('consent_token_id'),
      state: params.get('state'),
      error: params.get('error_description') || params.get('error'),
      rsid: params.get('rsid'),
      scopes: scopeRaw ? scopeRaw.split(/[\s,+]+/).filter(Boolean) : [],
      app_id: params.get('app_id'),
      brand: params.get('brand'),
    };
  }

  /**
   * Exchanges a redirect authorization code (and PKCE verifier) for an active RmasinAuthResponse
   * via the Sovereign Extension API, then persists the session.
   */
  public async exchangeCodeForSession(code: string, codeVerifier?: string, state?: string): Promise<RmasinAuthResponse> {
    if (!code || typeof code !== 'string') {
      throw new Error('[RMASIN SDK] Authorization code is required for exchange.');
    }

    const redirectUri = safeSessionGet(`${this.config.storagePrefix}_redirect_uri`) || this.config.redirectUri;

    const response = await fetchWithTimeout(this.config.apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action: 'exchange_code',
        app_id: this.config.appId,
        brand: this.config.brand,
        code,
        consent_token_id: code,
        code_verifier: codeVerifier,
        state,
        redirect_uri: redirectUri,
        sdk_version: SDK_VERSION,
      }),
    });

    const text = await response.text();
    let parsed: Record<string, unknown> = {};
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      throw new Error(`[RMASIN SDK] Invalid JSON response from authorization code exchange (${response.status}).`);
    }

    if (!response.ok || parsed.valid === false || typeof parsed.error === 'string') {
      throw new Error(String(parsed.error || `Authorization code exchange failed (${response.status}).`));
    }

    const authPayload = this.normalizeAuthResponse(parsed as unknown as Partial<RmasinAuthResponse>);
    this.saveSession(authPayload);
    return authPayload;
  }

  /**
   * Validates redirect OAuth state strictly (clearing one-time sessionStorage state & verifier),
   * checks error params, exchanges the authorization code for a session, cleans sensitive query
   * params from the browser URL, and returns the authenticated RmasinAuthResponse (or null if no callback).
   */
  public async handleRedirectCallback(): Promise<RmasinAuthResponse | null> {
    if (typeof window === 'undefined') return null;

    const search = window.location.search || '';
    const parsed = this.parseRedirectParams();
    if (!parsed.code && !parsed.token && !parsed.consent_token_id && !parsed.error) {
      return null;
    }

    const cacheKey = `${this.config.storagePrefix}::${search}`;
    const storedPendingState = safeSessionGet(`${this.config.storagePrefix}_state`);
    const existing = redirectCallbackCache.get(cacheKey);
    if (existing) {
      // Only reuse the cached promise unless a brand-new matching state was explicitly re-staged
      if (!parsed.state || storedPendingState !== parsed.state) {
        return existing;
      }
      redirectCallbackCache.delete(cacheKey);
    }

    const executeCallback = async (): Promise<RmasinAuthResponse | null> => {
      const expectedState = safeSessionGet(`${this.config.storagePrefix}_state`);
      const savedVerifier = safeSessionGet(`${this.config.storagePrefix}_verifier`);

      // Consume stored one-time state & verifier immediately to prevent replay
      safeSessionRemove(`${this.config.storagePrefix}_state`);
      safeSessionRemove(`${this.config.storagePrefix}_verifier`);
      safeSessionRemove(`${this.config.storagePrefix}_redirect_uri`);

      if (!parsed.state || !expectedState || parsed.state !== expectedState) {
        throw new Error('[RMASIN SDK] OAuth state mismatch or expired callback state. Potential CSRF.');
      }

      if (parsed.error) {
        throw new Error(parsed.error);
      }

      const codeOrToken = parsed.code || parsed.consent_token_id || parsed.token;
      if (!codeOrToken) {
        return null;
      }

      const startTime = Date.now();
      // Always verify and exchange the code with the enclave; never synthesize an unverified local session.
      const authResponse = await this.exchangeCodeForSession(codeOrToken, savedVerifier ?? undefined, parsed.state);

      // Scrub one-time auth params from browser URL bar cleanly
      try {
        const cleanUrl = new URL(window.location.href);
        for (const param of ['code', 'token', 'consent_token_id', 'state', 'rsid', 'scopes', 'scope', 'app_id', 'brand', 'status']) {
          cleanUrl.searchParams.delete(param);
        }
        window.history.replaceState(window.history.state, '', `${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`);
      } catch {
        /* ignore URL rewrite errors in non-standard environments */
      }

      await this.recordEvent({
        event: 'CONSENT_GRANTED',
        status: 'SUCCESS',
        rsid: authResponse.identity?.rsid_display,
        latency_ms: Date.now() - startTime,
        metadata: {
          brand: this.config.brand,
          mode: 'redirect',
          scopes: authResponse.scopes,
        },
      }).catch(() => {});

      return authResponse;
    };

    if (redirectCallbackCache.size > 50) {
      redirectCallbackCache.clear();
    }

    const promise = executeCallback();
    redirectCallbackCache.set(cacheKey, promise);
    promise.then(
      (res) => {
        if (!res && redirectCallbackCache.get(cacheKey) === promise) {
          redirectCallbackCache.delete(cacheKey);
        }
      },
      () => {
        setTimeout(() => {
          if (redirectCallbackCache.get(cacheKey) === promise) {
            redirectCallbackCache.delete(cacheKey);
          }
        }, 0);
      }
    );

    return promise;
  }

  /**
   * Emits a telemetry event directly to the app dashboard stream
   */
  public async recordEvent(event: TelemetryEventPayload): Promise<boolean> {
    try {
      const response = await fetchWithTimeout(this.config.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'record_event',
          app_id: event.app_id || event.appId || this.config.appId,
          event: event.event,
          status: event.status,
          rsid: event.rsid,
          latency_ms: event.latency_ms,
          sdk_version: SDK_VERSION,
          metadata: {
            brand: this.config.brand,
            client_sdk: `@rmiasin/auth-sdk@${SDK_VERSION}`,
            sdk_version: SDK_VERSION,
            ...(event.metadata || {}),
          },
        }),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  /**
   * Look up Crockford Base32 RSID format and registry presence (public non-PII check)
   */
  public async verifyRsid(
    rsid: string
  ): Promise<{ validFormat: boolean; found: boolean; rsidDisplay?: string; error?: string }> {
    if (!validateRsidFormat(rsid)) {
      return { validFormat: false, found: false };
    }
    try {
      const response = await fetchWithTimeout(this.config.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'verify', rsid, sdk_version: SDK_VERSION }),
      });

      const body = await response.text();
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(body) as Record<string, unknown>;
      } catch {
        return {
          validFormat: false,
          found: false,
          error: `RSID verification endpoint returned non-JSON (HTTP ${response.status}).`,
        };
      }

      if (!response.ok) {
        return {
          validFormat: false,
          found: false,
          error: String(data.error || `RSID verification failed with HTTP ${response.status}`),
        };
      }

      return {
        validFormat: Boolean(data.valid_format),
        found: Boolean(data.found),
        rsidDisplay: typeof data.rsid_display === 'string' ? data.rsid_display : undefined,
      };
    } catch (error) {
      return {
        validFormat: false,
        found: false,
        error: error instanceof Error ? error.message : 'Network error verifying RSID',
      };
    }
  }

  /**
   * Fetches real-time public telemetry metrics for this registered application
   */
  public async getMetrics(): Promise<AppTelemetryMetrics | null> {
    try {
      const response = await fetchWithTimeout(this.config.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'get_metrics',
          app_id: this.config.appId,
          sdk_version: SDK_VERSION,
        }),
      });
      if (response.ok) {
        const text = await response.text();
        try {
          const parsed = JSON.parse(text) as Record<string, unknown>;
          if (parsed && typeof parsed === 'object' && !('error' in parsed)) {
            const totalAuths = Number(parsed.total_authentications ?? parsed.total_logins ?? 0);
            const failedCount = Number(parsed.failed_validations ?? 0);
            return {
              app_id: String(parsed.app_id || this.config.appId),
              brand: typeof parsed.brand === 'string' ? parsed.brand : this.config.brand,
              total_authentications: totalAuths,
              active_grants: Number(parsed.active_grants ?? 0),
              avg_response_time_ms: Number(parsed.avg_response_time_ms ?? 0),
              failed_validations: failedCount,
              verified_integrity_rate: Number(
                parsed.verified_integrity_rate ??
                  Math.round(((Math.max(totalAuths - failedCount, 0) * 100) / Math.max(totalAuths, 1)) * 10) / 10
              ),
              recent_events: Array.isArray(parsed.recent_events)
                ? (parsed.recent_events as AppTelemetryMetrics['recent_events'])
                : Array.isArray(parsed.events)
                  ? (parsed.events as AppTelemetryMetrics['recent_events'])
                  : undefined,
              events: Array.isArray(parsed.events) ? (parsed.events as Array<Record<string, unknown>>) : undefined,
            };
          }
        } catch {
          // fallback below
        }
      }

      const restFilter = buildRegisteredAppsPublicRestFilter(this.config.appId);
      const restUrl =
        `https://axabpwxfvqsjpyvevaeg.supabase.co/rest/v1/registered_apps_public?${restFilter}&select=*`;
      const dbRes = await fetchWithTimeout(restUrl, {
        headers: {
          apikey:
            'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF4YWJwd3hmdnFzanB5dmV2YWVnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAxMDUxNDQsImV4cCI6MjEwNTY4MTE0NH0.GkaTcTRbm59N6NNyry0K6GhAI3wGr69QkLpoZzR1opM',
        },
      });

      if (dbRes.ok) {
        const rows = (await dbRes.json()) as Record<string, unknown>[];
        if (Array.isArray(rows) && rows.length > 0) {
          const app = rows[0];
          const totalAuths = Number(app.total_authentications ?? 0);
          const failedCount = Number(app.failed_validations ?? 0);
          return {
            app_id: String(app.app_id || this.config.appId),
            brand: typeof app.brand === 'string' ? app.brand : this.config.brand,
            total_authentications: totalAuths,
            active_grants: Number(app.active_grants ?? 0),
            avg_response_time_ms: Number(app.avg_response_time_ms ?? 0),
            failed_validations: failedCount,
            verified_integrity_rate:
              Math.round(((Math.max(totalAuths - failedCount, 0) * 100) / Math.max(totalAuths, 1)) * 10) / 10,
          };
        }
      }

      return null;
    } catch {
      return null;
    }
  }

  /**
   * Verifies public application reachability from browser code without handling API secrets.
   * For server API key validation, always use RmasinServer.verifyConnection() on your backend.
   */
  public async verifyConnection(): Promise<ConnectionVerificationResult> {
    const startTime = Date.now();
    const endpoint = this.config.apiUrl;

    try {
      const restFilter = buildRegisteredAppsPublicRestFilter(this.config.appId);
      const restUrl =
        `https://axabpwxfvqsjpyvevaeg.supabase.co/rest/v1/registered_apps_public?${restFilter}&select=*`;

      const dbRes = await fetchWithTimeout(restUrl, {
        headers: {
          apikey:
            'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF4YWJwd3hmdnFzanB5dmV2YWVnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAxMDUxNDQsImV4cCI6MjEwNTY4MTE0NH0.GkaTcTRbm59N6NNyry0K6GhAI3wGr69QkLpoZzR1opM',
        },
      });

      const latencyMs = Date.now() - startTime;
      if (dbRes.ok) {
        const rows = (await dbRes.json()) as Record<string, unknown>[];
        if (Array.isArray(rows) && rows.length > 0) {
          const app = rows[0];
          return {
            connected: true,
            status: 'OPERATIONAL',
            brand: (app.brand as SovereignBrand) || this.config.brand,
            app_id: String(app.app_id || this.config.appId),
            app_name: String(app.app_name || 'Sovereign Application'),
            connection_tier: String(app.connection_tier || 'VERIFIED_PARTNER'),
            review_status: String(app.review_status || 'APPROVED'),
            database_connected: true,
            // Browser clients do not hold or verify server secret API keys
            key_valid: false,
            enclave_status: 'ONLINE',
            requested_scopes: Array.isArray(app.requested_scopes) ? (app.requested_scopes as string[]) : undefined,
            server_timestamp: new Date().toISOString(),
            latency_ms: latencyMs,
            gateway_url: endpoint,
          };
        }
      }

      // Gateway public fallback if REST registry view is unreachable or restricted
      const gwRes = await fetchWithTimeout(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'verify_connection',
          app_id: this.config.appId,
          brand: this.config.brand,
          public_check: true,
          sdk_version: SDK_VERSION,
        }),
      });

      const gwLatency = Date.now() - startTime;
      if (gwRes.ok) {
        const gwJson = (await gwRes.json()) as Record<string, unknown>;
        if (gwJson.connected === true) {
          return {
            connected: true,
            status: String(gwJson.status || 'OPERATIONAL'),
            brand: (gwJson.brand as SovereignBrand) || this.config.brand,
            app_id: String(gwJson.app_id || this.config.appId),
            app_name: gwJson.app_name ? String(gwJson.app_name) : 'Sovereign Application',
            connection_tier: gwJson.connection_tier ? String(gwJson.connection_tier) : 'VERIFIED_PARTNER',
            review_status: gwJson.review_status ? String(gwJson.review_status) : 'APPROVED',
            database_connected: Boolean(gwJson.database_connected ?? true),
            key_valid: false,
            enclave_status: 'ONLINE',
            requested_scopes: Array.isArray(gwJson.requested_scopes)
              ? (gwJson.requested_scopes as string[])
              : undefined,
            server_timestamp:
              typeof gwJson.server_timestamp === 'string' ? gwJson.server_timestamp : new Date().toISOString(),
            latency_ms: gwLatency,
            gateway_url: endpoint,
          };
        }
      }

      return {
        connected: false,
        status: 'FAILED',
        brand: this.config.brand,
        app_id: this.config.appId,
        database_connected: false,
        key_valid: false,
        latency_ms: Date.now() - startTime,
        gateway_url: endpoint,
        error: 'Application not found in public registry',
      };
    } catch (err) {
      return {
        connected: false,
        status: 'FAILED',
        brand: this.config.brand,
        app_id: this.config.appId,
        database_connected: false,
        key_valid: false,
        latency_ms: Date.now() - startTime,
        gateway_url: endpoint,
        error: err instanceof Error ? err.message : 'Network error checking public registry',
      };
    }
  }

  /**
   * Builds a shareable public directory URL for an RSID or @username/@handle.
   */
  public getShareableProfileUrl(identifier: string, baseUrl?: string): string {
    const clean = String(identifier || '').trim().replace(/^@+/, '');
    const origin = (baseUrl || this.config.portalUrl || OFFICIAL_PORTAL_URL).replace(/\/+$/, '');
    if (!clean) return `${origin}/directory`;
    return `${origin}/u/${encodeURIComponent(clean)}`;
  }

  /**
   * Fetches strictly PUB-visible public dossier data for any Citizen, Institution,
   * Asset, AI Agent, NPC, or System by RSID or @username / reserved handle.
   * No API secret is required; PRV/ADM/CON-only fields are never returned.
   */
  public async getPublicProfile(identifier: string): Promise<PublicIdentityRecord | null> {
    const clean = String(identifier || '').trim();
    if (!clean) return null;
    try {
      const response = await fetchWithTimeout(this.config.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'public_profile',
          identifier: clean,
          app_id: this.config.appId,
          sdk_version: SDK_VERSION,
        }),
      });
      if (!response.ok) return null;
      const data = (await response.json()) as Record<string, unknown>;
      if (!data || data.found !== true) return null;
      return data as unknown as PublicIdentityRecord;
    } catch {
      return null;
    }
  }

  /**
   * Searches the Sovereign Public Directory by RSID, @username, entity name,
   * or bio keyword across all 6 entity classes. Returns only PUB-visible fields.
   */
  public async searchPublicProfiles(
    query = '',
    options?: { identityClass?: string; limit?: number }
  ): Promise<PublicSearchResponse> {
    const empty: PublicSearchResponse = {
      query,
      identity_class: options?.identityClass ?? null,
      count: 0,
      results: [],
    };
    try {
      const response = await fetchWithTimeout(this.config.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'public_search',
          query,
          identity_class: options?.identityClass ?? null,
          limit: options?.limit ?? 24,
          app_id: this.config.appId,
          sdk_version: SDK_VERSION,
        }),
      });
      if (!response.ok) return empty;
      const data = (await response.json()) as Record<string, unknown>;
      const results = Array.isArray(data?.results) ? (data.results as PublicIdentityRecord[]) : [];
      return {
        query: String(data?.query ?? query),
        identity_class: typeof data?.identity_class === 'string' ? data.identity_class : options?.identityClass ?? null,
        count: Number(data?.count ?? results.length),
        results,
      };
    } catch {
      return empty;
    }
  }

  private normalizeAuthResponse(raw: Partial<RmasinAuthResponse>): RmasinAuthResponse {
    const issuedMs = normalizeEpochMs(raw.identity?.issued_at) ?? Date.now();
    const resolvedExpiresMs = resolveSessionExpiresAtMs(raw);
    const expiresInSec =
      typeof raw.expires_in === 'number' && Number.isFinite(raw.expires_in)
        ? raw.expires_in
        : resolvedExpiresMs !== null
          ? Math.max(0, Math.floor((resolvedExpiresMs - issuedMs) / 1000))
          : 2_592_000;
    const expiresMs = resolvedExpiresMs ?? issuedMs + expiresInSec * 1000;
    const primaryTokenId = String(raw.consent_token_id || raw.token || '');

    return {
      consent_token_id: primaryTokenId,
      token: String(raw.token || primaryTokenId),
      brand: raw.brand || raw.identity?.brand || this.config.brand,
      app_id: raw.app_id || raw.identity?.app_id || this.config.appId,
      scopes: Array.isArray(raw.scopes) ? raw.scopes : [],
      expires_in: expiresInSec,
      identity: {
        identity_id: String(raw.identity?.identity_id || ''),
        rsid_display: String(raw.identity?.rsid_display || ''),
        rsid_canonical: String(raw.identity?.rsid_canonical || ''),
        identity_class: String(raw.identity?.identity_class || 'CITIZEN'),
        identity_subclass: raw.identity?.identity_subclass,
        lifecycle_status: raw.identity?.lifecycle_status,
        biometric_status: raw.identity?.biometric_status,
        trust_tier: String(raw.identity?.trust_tier || 'TIER_1'),
        brand: raw.identity?.brand || raw.brand || this.config.brand,
        app_id: raw.identity?.app_id || raw.app_id || this.config.appId,
        nation_of_operation: raw.identity?.nation_of_operation,
        registration_jurisdiction: raw.identity?.registration_jurisdiction,
        contact_email: raw.identity?.contact_email ?? null,
        reserved_handle: raw.identity?.reserved_handle ?? null,
        username: raw.identity?.username ?? raw.identity?.reserved_handle ?? null,
        nickname: raw.identity?.nickname ?? raw.identity?.display_name ?? null,
        display_name: raw.identity?.display_name ?? null,
        bio: raw.identity?.bio ?? null,
        description: raw.identity?.description ?? null,
        origin: raw.identity?.origin,
        created_at: raw.identity?.created_at,
        public_profile: raw.identity?.public_profile,
        citizen_profile: raw.identity?.citizen_profile,
        entity_profile: raw.identity?.entity_profile,
        checksum_verified: Boolean(raw.identity?.checksum_verified ?? true),
        issued_at: issuedMs,
        expires_at: expiresMs,
      },
    };
  }

  private emitSessionChanged(session: RmasinAuthResponse | null): void {
    if (typeof window === 'undefined' || typeof CustomEvent === 'undefined') return;
    try {
      window.dispatchEvent(
        new CustomEvent(SESSION_CHANGED_EVENT, {
          detail: { storagePrefix: this.config.storagePrefix, session },
        })
      );
    } catch {
      /* ignore */
    }
  }

  /**
   * Normalize timestamps and persist active session safely in storage.
   */
  public saveSession(response: RmasinAuthResponse): void {
    const normalized = this.normalizeAuthResponse(response);
    safeLocalSet(`${this.config.storagePrefix}_session`, JSON.stringify(normalized));
    this.emitSessionChanged(normalized);
  }

  /**
   * Get active authenticated session if present and unexpired (handling ms, seconds, ISO strings, and boundary equality).
   */
  public getSession(): RmasinAuthResponse | null {
    const raw = safeLocalGet(`${this.config.storagePrefix}_session`);
    if (!raw) return null;
    try {
      const data = JSON.parse(raw) as RmasinAuthResponse;
      if (!data || typeof data !== 'object' || (!data.consent_token_id && !data.token)) {
        this.logout();
        return null;
      }
      const expiresAtMs = resolveSessionExpiresAtMs(data);
      if (expiresAtMs !== null && Date.now() >= expiresAtMs) {
        this.logout();
        return null;
      }
      return data;
    } catch {
      this.logout();
      return null;
    }
  }

  /**
   * Returns true if no valid unexpired session is active.
   */
  public isTokenExpired(): boolean {
    return this.getSession() === null;
  }

  /**
   * Returns milliseconds remaining until current session token expiration, or null if no active session/TTL.
   */
  public getRemainingTtlMs(): number | null {
    const session = this.getSession();
    if (!session) return null;
    const expiresAtMs = resolveSessionExpiresAtMs(session);
    if (expiresAtMs === null) return null;
    return Math.max(0, expiresAtMs - Date.now());
  }

  /**
   * Clear local session and one-time redirect state.
   */
  public logout(): void {
    clearRedirectCallbackCacheForPrefix(this.config.storagePrefix);
    safeLocalRemove(`${this.config.storagePrefix}_session`);
    safeSessionRemove(`${this.config.storagePrefix}_state`);
    safeSessionRemove(`${this.config.storagePrefix}_verifier`);
    safeSessionRemove(`${this.config.storagePrefix}_redirect_uri`);
    this.emitSessionChanged(null);
  }
}

const DYNAMIC_RSID_PREFIX_RE = /^RA[CNIASG][0-9]/;
const LEGACY_RSID_PREFIXES = ['RAL', 'RMI', 'CEL'] as const;
const CROCKFORD_BODY_RE = /^[0123456789ABCDEFGHJKMNPQRSTVWXYZ]+$/;

/**
 * Universal RSID validator supporting dynamic class prefixes
 * (RAI0-RAI9, RAC0-RAC9, RAN*, RAA*, RAS*, RAG*), legacy prefixes
 * (RAL, RMI, CEL), and Crockford Base32 bodies.
 */
export function validateRsidFormat(rsid: string): boolean {
  if (!rsid || typeof rsid !== 'string') return false;
  const clean = rsid.trim().toUpperCase().replace(/[\s-]+/g, '');
  if (clean.length !== 16 || !/^[0-9A-Z]{16}$/.test(clean)) return false;

  if (DYNAMIC_RSID_PREFIX_RE.test(clean)) {
    return CROCKFORD_BODY_RE.test(clean.slice(4));
  }

  const matchedLegacyPrefix = LEGACY_RSID_PREFIXES.find((p) => clean.startsWith(p));
  if (matchedLegacyPrefix) {
    return CROCKFORD_BODY_RE.test(clean.slice(matchedLegacyPrefix.length));
  }
  return CROCKFORD_BODY_RE.test(clean);
}

/**
 * Authoritative Application Database Schemas for persisting authenticated RMIASIN users.
 */
export const DATABASE_SCHEMAS = {
  postgres: `CREATE TABLE IF NOT EXISTS app_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rmiasin_identity_id VARCHAR(64) UNIQUE NOT NULL,
  rsid_display VARCHAR(32) NOT NULL,
  rsid_canonical VARCHAR(32) NOT NULL,
  trust_tier VARCHAR(16) NOT NULL DEFAULT 'TIER_1',
  identity_class VARCHAR(32) NOT NULL DEFAULT 'CITIZEN',
  identity_subclass VARCHAR(64),
  lifecycle_status VARCHAR(64),
  brand VARCHAR(32) NOT NULL DEFAULT 'RALTECALV',
  app_id VARCHAR(64) NOT NULL,
  session_token TEXT,
  consent_token_id VARCHAR(64),
  granted_scopes JSONB DEFAULT '[]'::jsonb,
  contact_email VARCHAR(255),
  nation_of_operation VARCHAR(64),
  username VARCHAR(64),
  nickname VARCHAR(128),
  display_name VARCHAR(128),
  bio TEXT,
  description TEXT,
  profile_data JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_login_at TIMESTAMPTZ DEFAULT NOW()
);

-- Recommended indexes for high-throughput sovereign lookups
CREATE INDEX IF NOT EXISTS idx_app_users_rmiasin_id ON app_users(rmiasin_identity_id);
CREATE INDEX IF NOT EXISTS idx_app_users_rsid_canonical ON app_users(rsid_canonical);
CREATE INDEX IF NOT EXISTS idx_app_users_app_id ON app_users(app_id);
CREATE INDEX IF NOT EXISTS idx_app_users_username ON app_users(username);`,

  prisma: `model AppUser {
  id                 String    @id @default(uuid())
  rmiasinIdentityId  String    @unique @map("rmiasin_identity_id")
  rsidDisplay        String    @map("rsid_display")
  rsidCanonical      String    @map("rsid_canonical")
  trustTier          String    @default("TIER_1") @map("trust_tier")
  identityClass      String    @default("CITIZEN") @map("identity_class")
  identitySubclass   String?   @map("identity_subclass")
  lifecycleStatus    String?   @map("lifecycle_status")
  brand              String    @default("RALTECALV")
  appId              String    @map("app_id")
  sessionToken       String?   @map("session_token")
  consentTokenId     String?   @map("consent_token_id")
  grantedScopes      Json      @default("[]") @map("granted_scopes")
  contactEmail       String?   @map("contact_email")
  nationOfOperation  String?   @map("nation_of_operation")
  username           String?   @map("username")
  nickname           String?   @map("nickname")
  displayName        String?   @map("display_name")
  bio                String?   @map("bio")
  description        String?   @map("description")
  profileData        Json      @default("{}") @map("profile_data")
  createdAt          DateTime  @default(now()) @map("created_at")
  lastLoginAt        DateTime  @default(now()) @map("last_login_at")

  @@map("app_users")
}`,

  drizzle: `import { pgTable, uuid, varchar, text, jsonb, timestamp } from 'drizzle-orm/pg-core';

export const appUsers = pgTable('app_users', {
  id: uuid('id').primaryKey().defaultRandom(),
  rmiasinIdentityId: varchar('rmiasin_identity_id', { length: 64 }).notNull().unique(),
  rsidDisplay: varchar('rsid_display', { length: 32 }).notNull(),
  rsidCanonical: varchar('rsid_canonical', { length: 32 }).notNull(),
  trustTier: varchar('trust_tier', { length: 16 }).notNull().default('TIER_1'),
  identityClass: varchar('identity_class', { length: 32 }).notNull().default('CITIZEN'),
  identitySubclass: varchar('identity_subclass', { length: 64 }),
  lifecycleStatus: varchar('lifecycle_status', { length: 64 }),
  brand: varchar('brand', { length: 32 }).notNull().default('RALTECALV'),
  appId: varchar('app_id', { length: 64 }).notNull(),
  sessionToken: text('session_token'),
  consentTokenId: varchar('consent_token_id', { length: 64 }),
  grantedScopes: jsonb('granted_scopes').default([]),
  contactEmail: varchar('contact_email', { length: 255 }),
  nationOfOperation: varchar('nation_of_operation', { length: 64 }),
  username: varchar('username', { length: 64 }),
  nickname: varchar('nickname', { length: 128 }),
  displayName: varchar('display_name', { length: 128 }),
  bio: text('bio'),
  description: text('description'),
  profileData: jsonb('profile_data').default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }).defaultNow(),
});`,

  mongodb: `import mongoose, { Schema } from 'mongoose';

const AppUserSchema = new Schema({
  rmiasin_identity_id: { type: String, required: true, unique: true, index: true },
  rsid_display: { type: String, required: true },
  rsid_canonical: { type: String, required: true, index: true },
  trust_tier: { type: String, default: 'TIER_1' },
  identity_class: { type: String, default: 'CITIZEN' },
  identity_subclass: { type: String },
  lifecycle_status: { type: String },
  brand: { type: String, default: 'RALTECALV' },
  app_id: { type: String, required: true, index: true },
  session_token: { type: String },
  consent_token_id: { type: String },
  granted_scopes: [{ type: String }],
  contact_email: { type: String },
  nation_of_operation: { type: String },
  username: { type: String, index: true },
  nickname: { type: String },
  display_name: { type: String },
  bio: { type: String },
  description: { type: String },
  profile_data: { type: Schema.Types.Mixed, default: {} },
  authenticated_at: { type: Date, default: Date.now },
  last_login_at: { type: Date, default: Date.now },
});

export const AppUser = mongoose.models.AppUser || mongoose.model('AppUser', AppUserSchema);`,
};

/**
 * Step-by-Step Developer Integration Guide for adding Log In with RMASIN into external apps
 */
export const INTEGRATION_GUIDE = {
  title: 'Log In with RMASIN Integration Guide',
  version: 'Schema 0300 · Protocol 5.1.0',
  portal_url: 'https://rmiasin.raltecalv.com',
  steps: [
    {
      step: 1,
      name: 'Register Application in Developer Portal',
      description:
        'Visit the RMIASIN Developer Portal (https://rmiasin.raltecalv.com/apps), click "Register New Application", and obtain your App ID (e.g. RALTECALV_APP_ACME_5E8D) and API Secret Key.',
      notes: 'Never select NATIVE tier unless building an enclave binary. Store your API Key securely in server environment variables.',
    },
    {
      step: 2,
      name: 'Install Official SDK',
      description: 'Add the @rmiasin/auth-sdk package to your project.',
      command: 'npm install @rmiasin/auth-sdk',
    },
    {
      step: 3,
      name: 'Add Frontend Login Button or Hook',
      description:
        'Import RmasinLoginButton or useRmasinAuth in your React, Next.js, or Vite frontend to launch the sovereign consent authorization window.',
      example: `<RmasinLoginButton appId={import.meta.env.VITE_RMASIN_APP_ID} brand="RALTECALV" onSuccess={(auth) => fetch('/api/auth/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ consentTokenId: auth.consent_token_id || auth.token }) })} />`,
    },
    {
      step: 4,
      name: 'Verify Consent Token on Backend Server',
      description:
        'In your backend server (Express, Next.js Route Handler, Fastify), verify the presented token with RmasinServer.verifyConsentToken(consentTokenId).',
      example: `const verification = await rmasin.verifyConsentToken(consentTokenId); if (!verification.valid) throw new Error('Unauthorized');`,
    },
    {
      step: 5,
      name: 'Persist User in Your Private Application Database',
      description:
        'Format credentials using rmasin.toAppDatabaseRecord(verification) and upsert into your app_users table. Never rely on RMIASIN to store your app user profiles.',
      example: `const record = rmasin.toAppDatabaseRecord(verification); await db.app_users.upsert({ where: { rmiasin_identity_id: record.rmiasin_identity_id }, create: record, update: record });`,
    },
    {
      step: 6,
      name: 'Inspect Live Verification Events in Dashboard',
      description:
        'Open your Developer App Dashboard (/apps) to view real-time authentication traffic, enclave roundtrip latency, and Crockford RSIDs streaming from verified logins.',
    },
  ],
};
