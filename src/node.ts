/**
 * @rmiasin/auth-sdk/node — Node.js & Server-Side Verification Helper
 * Used by backend servers, APIs, and microservices to verify RMASIN consent tokens,
 * exchange redirect authorization codes, record cryptographic telemetry, and retrieve
 * sovereign identity claims.
 *
 * ⚠️ PROTOCOL INVARIANT & SECURITY ENFORCEMENT:
 * The RmasinServer SDK can ONLY verify tokens, authenticate users, and validate RSIDs.
 * It CANNOT create or register RMIASIN identities. Identity generation is strictly sovereign.
 *
 * 💾 APPLICATION DATABASE REQUIREMENT:
 * The RMIASIN registry does NOT host or manage your application's user records.
 * Upon verifying a token, your backend must store the returned credentials in YOUR own
 * database (PostgreSQL, Supabase, MySQL, MongoDB, SQLite).
 */

import type {
  RmasinAuthResponse,
  RmasinIdentityClaims,
  ConsentScope,
  StandardConsentScope,
  SovereignConsentScopeMeta,
  PublicIdentityRecord,
  PublicSearchResponse,
  SovereignBrand,
  SovereignApiKeyType,
  TelemetryEventPayload,
  AppTelemetryMetrics,
  ConnectionVerificationResult,
  BrandGatewayConfig,
} from './index';
import {
  SOVEREIGN_GATEWAYS,
  detectKeyBrand,
  detectKeyBrandOrNull,
  detectAppIdBrand,
  detectAppIdBrandOrNull,
  validateApiKeyFormat,
  validateRsidFormat,
  fetchWithTimeout,
  normalizeEpochMs,
  resolveSessionExpiresAtMs,
  sha256HexSync,
} from './index';

export interface RmasinServerConfig {
  /** Registered Application ID (UUID or branded ID e.g. RALTECALV_APP_IDEAROT_5E8D) */
  appId: string;
  /** Partner API Key issued in the RMIASIN Extension Portal (e.g. raltecalv_live_..., rmiasin_live_..., celestial_live_...) */
  apiKey: string;
  /** Sovereign Brand ecosystem ('RALTECALV' | 'RMIASIN' | 'CELESTIAL') - auto-detected from apiKey/appId if omitted */
  brand?: SovereignBrand;
  /** RMIASIN Portal Base URL */
  portalUrl?: string;
  /** RMIASIN Extension API Endpoint URL (defaults to the brand-specific sovereign gateway) */
  apiUrl?: string;
  /** Automatically emit telemetry events to the Enclave Gateway on verification */
  autoTelemetry?: boolean;
  /** Bounded in-memory cache TTL in ms for verified consent tokens (default: 10000ms; set 0 to disable) */
  tokenCacheTtlMs?: number;
}

export interface VerifyTokenResult {
  valid: boolean;
  identity_id?: string;
  app_id?: string;
  brand?: SovereignBrand;
  scopes?: ConsentScope[];
  profile?: Record<string, unknown>;
  public_profile?: Record<string, unknown>;
  citizen_profile?: Record<string, unknown>;
  entity_profile?: Record<string, unknown>;
  issued_at?: number;
  expires_at?: number;
  expired?: boolean;
  latency_ms?: number;
  error?: string;
  error_code?: string;
}

export interface RmasinMiddlewareUser {
  identity_id: string;
  app_id: string;
  brand: SovereignBrand;
  scopes: ConsentScope[];
  profile?: Record<string, unknown>;
  public_profile?: Record<string, unknown>;
  citizen_profile?: Record<string, unknown>;
  entity_profile?: Record<string, unknown>;
  expires_at?: number;
  latency_ms?: number;
}

export interface RmasinAuthenticatedRequest {
  headers: Record<string, string | string[] | undefined>;
  rmasinUser?: RmasinMiddlewareUser;
  [key: string]: unknown;
}

export const SDK_VERSION = '5.1.0';
export const DEFAULT_PORTAL_URL = 'https://rmiasin.raltecalv.com';
export const DEFAULT_API_URL = 'https://axabpwxfvqsjpyvevaeg.supabase.co/functions/v1/extension-api';
const DEFAULT_TOKEN_CACHE_TTL_MS = 10_000;
const MAX_TOKEN_CACHE_ENTRIES = 1000;

interface CachedVerificationEntry {
  result: VerifyTokenResult;
  cacheExpiresAtMs: number;
}

export class RmasinServer {
  private config: Required<RmasinServerConfig>;
  private verificationCache = new Map<string, CachedVerificationEntry>();

  constructor(config: RmasinServerConfig) {
    if (!config.appId || !config.apiKey) {
      throw new Error('[RMASIN Server SDK] Both appId and apiKey are required for server verification.');
    }

    const keyBrand = detectKeyBrandOrNull(config.apiKey);
    const appBrand = detectAppIdBrandOrNull(config.appId);

    if (!config.brand && keyBrand && appBrand && keyBrand !== appBrand) {
      throw new Error(
        `[RMASIN Server SDK] Brand mismatch: API key prefix indicates ${keyBrand} while appId indicates ${appBrand}.`
      );
    }

    const detectedBrand: SovereignBrand = config.brand ?? keyBrand ?? appBrand ?? 'RALTECALV';

    const keyCheck = validateApiKeyFormat(config.apiKey, detectedBrand);
    if (!keyCheck.valid) {
      throw new Error(`[RMASIN Server SDK] ${keyCheck.error || 'Invalid API key format.'}`);
    }

    const gateway = SOVEREIGN_GATEWAYS[detectedBrand] || SOVEREIGN_GATEWAYS.RALTECALV;

    this.config = {
      appId: config.appId,
      apiKey: config.apiKey,
      brand: detectedBrand,
      portalUrl: (config.portalUrl || gateway.portalUrl).replace(/\/+$/, ''),
      apiUrl: (config.apiUrl || gateway.apiUrl).replace(/\/+$/, ''),
      autoTelemetry: config.autoTelemetry ?? true,
      tokenCacheTtlMs:
        typeof config.tokenCacheTtlMs === 'number' && config.tokenCacheTtlMs >= 0
          ? config.tokenCacheTtlMs
          : DEFAULT_TOKEN_CACHE_TTL_MS,
    };
  }

  /**
   * Returns current configured Brand
   */
  public getBrand(): SovereignBrand {
    return this.config.brand;
  }

  /**
   * Returns dedicated gateway configuration for the current brand
   */
  public getBrandGateway(): BrandGatewayConfig {
    return SOVEREIGN_GATEWAYS[this.config.brand] || SOVEREIGN_GATEWAYS.RALTECALV;
  }

  /**
   * Clears in-memory verified token cache
   */
  public clearTokenCache(): void {
    this.verificationCache.clear();
  }

  /**
   * Helper to format verified token claims into a normalized record ready for insertion
   * into your application's private user database.
   */
  public toAppDatabaseRecord(verification: VerifyTokenResult): {
    rmiasin_identity_id: string;
    rsid_display: string;
    rsid_canonical: string;
    trust_tier: string;
    identity_class: string;
    identity_subclass?: string;
    lifecycle_status?: string;
    brand: string;
    app_id: string;
    granted_scopes: string[];
    contact_email: string | null;
    nation_of_operation?: string;
    username?: string | null;
    nickname?: string | null;
    display_name?: string | null;
    bio?: string | null;
    description?: string | null;
    profile_data: Record<string, unknown>;
    verified_at: string;
  } | null {
    if (!verification.valid || !verification.identity_id) return null;
    const prof = (verification.profile || {}) as Record<string, unknown>;
    const rsidDisplay = String(prof.rsid_display || prof.rsid || verification.identity_id);
    const rsidCanonical = rsidDisplay.replace(/[^0-9A-Z]/gi, '').toUpperCase();

    return {
      rmiasin_identity_id: verification.identity_id,
      rsid_display: rsidDisplay,
      rsid_canonical: rsidCanonical,
      trust_tier: String(prof.trust_tier || 'TIER_1'),
      identity_class: String(prof.identity_class || 'CITIZEN'),
      identity_subclass: typeof prof.identity_subclass === 'string' ? prof.identity_subclass : undefined,
      lifecycle_status: typeof prof.lifecycle_status === 'string' ? prof.lifecycle_status : undefined,
      brand: String(verification.brand || this.config.brand),
      app_id: String(verification.app_id || this.config.appId),
      granted_scopes: (verification.scopes || []).map(String),
      contact_email: typeof prof.contact_email === 'string' ? prof.contact_email : null,
      nation_of_operation: typeof prof.nation_of_operation === 'string' ? prof.nation_of_operation : undefined,
      username: typeof prof.username === 'string' ? prof.username : (typeof prof.reserved_handle === 'string' ? prof.reserved_handle : null),
      nickname: typeof prof.nickname === 'string' ? prof.nickname : (typeof prof.display_name === 'string' ? prof.display_name : null),
      display_name: typeof prof.display_name === 'string' ? prof.display_name : null,
      bio: typeof prof.bio === 'string' ? prof.bio : null,
      description: typeof prof.description === 'string' ? prof.description : null,
      profile_data: {
        ...prof,
        public_profile: verification.public_profile,
        citizen_profile: verification.citizen_profile,
        entity_profile: verification.entity_profile,
      },
      verified_at: new Date().toISOString(),
    };
  }

  /**
   * Emits a telemetry verification event to the enclave gateway.
   * Telemetry streams live directly to your Developer App Dashboard.
   */
  public async recordTelemetryEvent(payload: TelemetryEventPayload): Promise<boolean> {
    try {
      const response = await fetchWithTimeout(this.config.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-rmiasin-app-id': this.config.appId,
          'x-rmiasin-api-key': this.config.apiKey,
          'x-rmiasin-sdk-version': SDK_VERSION,
        },
        body: JSON.stringify({
          action: 'record_event',
          app_id: payload.app_id || payload.appId || this.config.appId,
          api_key: this.config.apiKey,
          event: payload.event,
          status: payload.status,
          rsid: payload.rsid,
          latency_ms: payload.latency_ms,
          sdk_version: SDK_VERSION,
          metadata: {
            brand: this.config.brand,
            source: `@rmiasin/auth-sdk/node@${SDK_VERSION}`,
            sdk_version: SDK_VERSION,
            ...(payload.metadata || {}),
          },
        }),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  /**
   * Fetches real-time application metrics from the sovereign registry.
   */
  public async getAppMetrics(): Promise<AppTelemetryMetrics | null> {
    try {
      const response = await fetchWithTimeout(this.config.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-rmiasin-app-id': this.config.appId,
          'x-rmiasin-api-key': this.config.apiKey,
          'x-rmiasin-sdk-version': SDK_VERSION,
        },
        body: JSON.stringify({
          action: 'get_metrics',
          app_id: this.config.appId,
          api_key: this.config.apiKey,
          sdk_version: SDK_VERSION,
        }),
      });

      if (!response.ok) return null;
      const text = await response.text();
      try {
        return JSON.parse(text) as AppTelemetryMetrics;
      } catch {
        return null;
      }
    } catch {
      return null;
    }
  }

  /**
   * Exchanges an OAuth redirect authorization code (and optional PKCE code_verifier / state) on the backend.
   */
  public async exchangeAuthorizationCode(
    code: string,
    codeVerifier?: string,
    redirectUri?: string,
    state?: string
  ): Promise<(Partial<RmasinAuthResponse> & { valid: boolean; error?: string; error_code?: string })> {
    if (!code || typeof code !== 'string') {
      return { valid: false, error: 'Authorization code is required', error_code: 'MISSING_CODE' };
    }

    try {
      const response = await fetchWithTimeout(this.config.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-rmiasin-app-id': this.config.appId,
          'x-rmiasin-api-key': this.config.apiKey,
          'x-rmiasin-sdk-version': SDK_VERSION,
        },
        body: JSON.stringify({
          action: 'exchange_code',
          app_id: this.config.appId,
          api_key: this.config.apiKey,
          brand: this.config.brand,
          code,
          consent_token_id: code,
          code_verifier: codeVerifier,
          state,
          redirect_uri: redirectUri,
          sdk_version: SDK_VERSION,
        }),
      });

      const rawText = await response.text();
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        return {
          valid: false,
          error: `Invalid JSON response from exchange_code (${response.status})`,
          error_code: 'INVALID_GATEWAY_RESPONSE',
        };
      }

      if (!response.ok || data.valid === false || typeof data.error === 'string') {
        return {
          valid: false,
          error: String(data.error || `Authorization code exchange failed (${response.status})`),
          error_code: typeof data.error_code === 'string' ? data.error_code : undefined,
        };
      }

      return {
        valid: true,
        ...(data as Partial<RmasinAuthResponse>),
      };
    } catch (err) {
      return {
        valid: false,
        error: err instanceof Error ? err.message : 'Network error exchanging authorization code',
        error_code: 'NETWORK_ERROR',
      };
    }
  }

  /**
   * Verifies a client-presented consent token with the RMIASIN Extension API.
   * Uses a bounded short-TTL in-memory cache keyed by SHA-256 hash of the token
   * and fails closed on soft-error HTTP 200 payloads or expired timestamps.
   */
  public async verifyConsentToken(consentTokenId: string): Promise<VerifyTokenResult> {
    if (!consentTokenId || typeof consentTokenId !== 'string') {
      return { valid: false, error: 'consent_token_id is required' };
    }

    const cacheKey = this.config.tokenCacheTtlMs > 0 ? sha256HexSync(`${this.config.appId}:${consentTokenId}`) : null;
    if (cacheKey) {
      const cached = this.verificationCache.get(cacheKey);
      if (cached) {
        if (
          Date.now() < cached.cacheExpiresAtMs &&
          (cached.result.expires_at === undefined || Date.now() < cached.result.expires_at)
        ) {
          return cached.result;
        }
        this.verificationCache.delete(cacheKey);
      }
    }

    const start = Date.now();
    try {
      const endpoint = this.config.apiUrl;
      const response = await fetchWithTimeout(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-rmiasin-app-id': this.config.appId,
          'x-rmiasin-api-key': this.config.apiKey,
          'x-rmiasin-sdk-version': SDK_VERSION,
        },
        body: JSON.stringify({
          action: 'profile',
          app_id: this.config.appId,
          api_key: this.config.apiKey,
          consent_token_id: consentTokenId,
          sdk_version: SDK_VERSION,
        }),
      });

      const latencyMs = Date.now() - start;

      if (!response.ok) {
        const errText = await response.text();
        let parsedErr: Record<string, unknown> | null = null;
        try {
          parsedErr = JSON.parse(errText) as Record<string, unknown>;
        } catch {
          parsedErr = null;
        }

        const errMessage = parsedErr && typeof parsedErr.error === 'string'
          ? parsedErr.error
          : `Verification failed (${response.status}): ${errText}`;

        if (this.config.autoTelemetry) {
          await this.recordTelemetryEvent({
            event: 'FAILED_VALIDATION',
            status: 'FAILED',
            latency_ms: latencyMs,
            metadata: { error: errMessage, status_code: response.status },
          }).catch(() => {});
        }

        return {
          valid: false,
          latency_ms: latencyMs,
          error: errMessage,
          error_code: parsedErr && typeof parsedErr.error_code === 'string' ? parsedErr.error_code : undefined,
        };
      }

      const rawText = await response.text();
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        const snippet = rawText.replace(/<[^>]*>/g, '').trim().slice(0, 120);
        return {
          valid: false,
          latency_ms: latencyMs,
          error: `Invalid response from verification gateway (${response.status}): ${snippet || 'Expected JSON payload'}`,
          error_code: 'INVALID_GATEWAY_RESPONSE',
        };
      }

      const expiresAtMs = normalizeEpochMs(data.expires_at);
      const issuedAtMs = normalizeEpochMs(data.issued_at);
      const isExpired = expiresAtMs !== null && Date.now() >= expiresAtMs;

      if (
        data.valid === false ||
        typeof data.error === 'string' ||
        typeof data.identity_id !== 'string' ||
        !data.identity_id ||
        isExpired
      ) {
        const errMsg = isExpired
          ? 'CONSENT_TOKEN_EXPIRED'
          : typeof data.error === 'string'
            ? data.error
            : 'Invalid or expired consent token payload';

        if (this.config.autoTelemetry) {
          await this.recordTelemetryEvent({
            event: 'FAILED_VALIDATION',
            status: 'FAILED',
            latency_ms: latencyMs,
            metadata: { error: errMsg, status_code: response.status, expired: isExpired },
          }).catch(() => {});
        }

        return {
          valid: false,
          expired: isExpired || undefined,
          expires_at: expiresAtMs ?? undefined,
          issued_at: issuedAtMs ?? undefined,
          latency_ms: latencyMs,
          error: errMsg,
          error_code: isExpired
            ? 'CONSENT_TOKEN_EXPIRED'
            : typeof data.error_code === 'string'
              ? data.error_code
              : undefined,
        };
      }

      const prof = (typeof data.profile === 'object' && data.profile !== null ? data.profile : {}) as Record<string, unknown>;
      const rsid = String(prof.rsid_display || prof.rsid || data.identity_id || '');

      if (this.config.autoTelemetry) {
        await this.recordTelemetryEvent({
          event: 'SDK_TOKEN_VERIFIED',
          status: 'SUCCESS',
          rsid,
          latency_ms: latencyMs,
          metadata: {
            brand: this.config.brand,
            scopes: data.scopes,
          },
        }).catch(() => {});
      }

      const verified: VerifyTokenResult = {
        valid: true,
        identity_id: data.identity_id,
        app_id: this.config.appId,
        brand: this.config.brand,
        scopes: Array.isArray(data.scopes) ? (data.scopes as ConsentScope[]) : [],
        profile: prof,
        public_profile:
          typeof data.public_profile === 'object' && data.public_profile !== null
            ? (data.public_profile as Record<string, unknown>)
            : typeof prof.public_profile === 'object' && prof.public_profile !== null
              ? (prof.public_profile as Record<string, unknown>)
              : undefined,
        citizen_profile:
          typeof data.citizen_profile === 'object' && data.citizen_profile !== null
            ? (data.citizen_profile as Record<string, unknown>)
            : undefined,
        entity_profile:
          typeof data.entity_profile === 'object' && data.entity_profile !== null
            ? (data.entity_profile as Record<string, unknown>)
            : undefined,
        issued_at: issuedAtMs ?? undefined,
        expires_at: expiresAtMs ?? undefined,
        expired: false,
        latency_ms: latencyMs,
      };

      if (cacheKey && this.config.tokenCacheTtlMs > 0) {
        if (this.verificationCache.size >= MAX_TOKEN_CACHE_ENTRIES) {
          const oldestKey = this.verificationCache.keys().next().value;
          if (oldestKey) this.verificationCache.delete(oldestKey);
        }
        const remainingMs = expiresAtMs !== null ? Math.max(0, expiresAtMs - Date.now()) : this.config.tokenCacheTtlMs;
        const effectiveTtl = Math.min(this.config.tokenCacheTtlMs, remainingMs);
        if (effectiveTtl > 0) {
          this.verificationCache.set(cacheKey, {
            result: verified,
            cacheExpiresAtMs: Date.now() + effectiveTtl,
          });
        }
      }

      return verified;
    } catch (err) {
      const latencyMs = Date.now() - start;
      const errorMsg = err instanceof Error ? err.message : 'Network error verifying RMASIN token';

      if (this.config.autoTelemetry) {
        await this.recordTelemetryEvent({
          event: 'FAILED_VALIDATION',
          status: 'FAILED',
          latency_ms: latencyMs,
          metadata: { error: errorMsg },
        }).catch(() => {});
      }

      return {
        valid: false,
        latency_ms: latencyMs,
        error: errorMsg,
      };
    }
  }

  /**
   * Look up RSID format and registry presence
   */
  public async verifyRsid(
    rsid: string
  ): Promise<{ validFormat: boolean; found: boolean; rsidDisplay?: string; error?: string }> {
    try {
      const endpoint = this.config.apiUrl;
      const response = await fetchWithTimeout(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-rmiasin-sdk-version': SDK_VERSION,
        },
        body: JSON.stringify({ action: 'verify', rsid, sdk_version: SDK_VERSION }),
      });

      const body = await response.text();
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(body) as Record<string, unknown>;
      } catch {
        const contentType = response.headers.get('content-type') || 'unknown content type';
        return {
          validFormat: false,
          found: false,
          error: `RSID verification endpoint returned non-JSON (HTTP ${response.status}, ${contentType}). Check that apiUrl points to the deployed Supabase extension-api function, not the portal website.`,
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
   * Verifies live connection and partner API credentials against the sovereign enclave gateway.
   * Fails closed if gateway verification fails or returns non-JSON.
   */
  public async verifyConnection(): Promise<ConnectionVerificationResult> {
    const startTime = Date.now();
    const endpoint = this.config.apiUrl;

    try {
      const response = await fetchWithTimeout(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-rmiasin-app-id': this.config.appId,
          'x-rmiasin-api-key': this.config.apiKey,
          'x-rmiasin-sdk-version': SDK_VERSION,
        },
        body: JSON.stringify({
          action: 'verify_connection',
          app_id: this.config.appId,
          api_key: this.config.apiKey,
          brand: this.config.brand,
          sdk_version: SDK_VERSION,
        }),
      });

      const latencyMs = Date.now() - startTime;
      const text = await response.text();

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(text) as Record<string, unknown>;
      } catch {
        return {
          connected: false,
          status: 'FAILED',
          brand: this.config.brand,
          app_id: this.config.appId,
          database_connected: false,
          key_valid: false,
          latency_ms: latencyMs,
          gateway_url: endpoint,
          error: `Gateway returned non-JSON response (HTTP ${response.status})`,
          error_code: 'INVALID_GATEWAY_RESPONSE',
        };
      }

      if (!response.ok || parsed.connected === false || parsed.key_valid === false) {
        return {
          connected: false,
          status: 'FAILED',
          brand: (parsed.brand as SovereignBrand) || this.config.brand,
          app_id: String(parsed.app_id || this.config.appId),
          review_status: typeof parsed.review_status === 'string' ? parsed.review_status : undefined,
          database_connected: false,
          key_valid: false,
          latency_ms: latencyMs,
          gateway_url: endpoint,
          error: String(parsed.error || `HTTP ${response.status}: Server verification rejected`),
          error_code: typeof parsed.error_code === 'string' ? parsed.error_code : undefined,
        };
      }

      return {
        connected: Boolean(parsed.connected ?? true),
        status: String(parsed.status || 'OPERATIONAL'),
        brand: (parsed.brand as SovereignBrand) || this.config.brand,
        app_id: String(parsed.app_id || this.config.appId),
        app_name: parsed.app_name ? String(parsed.app_name) : undefined,
        connection_tier: parsed.connection_tier ? String(parsed.connection_tier) : undefined,
        review_status: parsed.review_status ? String(parsed.review_status) : undefined,
        database_connected: Boolean(parsed.database_connected ?? true),
        key_valid: Boolean(parsed.key_valid ?? true),
        key_brand: parsed.key_brand as SovereignBrand | undefined,
        key_prefix: typeof parsed.key_prefix === 'string' ? parsed.key_prefix : undefined,
        enclave_status: typeof parsed.enclave_status === 'string' ? parsed.enclave_status : 'ONLINE',
        requested_scopes: Array.isArray(parsed.requested_scopes) ? (parsed.requested_scopes as string[]) : undefined,
        server_timestamp: typeof parsed.server_timestamp === 'string' ? parsed.server_timestamp : new Date().toISOString(),
        latency_ms: latencyMs,
        gateway_url: endpoint,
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
        error: err instanceof Error ? err.message : 'Network error verifying connection',
        error_code: 'NETWORK_ERROR',
      };
    }
  }

  /**
   * Express / Connect middleware for protecting backend endpoints
   */
  public middleware(requiredScopes?: ConsentScope[]) {
    return async (req: RmasinAuthenticatedRequest | any, res: any, next: any) => {
      try {
        const authHeader = req?.headers?.authorization;
        if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
          return res.status(401).json({ error: 'Missing or malformed Authorization header with Bearer token' });
        }

        const token = authHeader.substring(7).trim();
        const verification = await this.verifyConsentToken(token);

        if (!verification.valid) {
          return res.status(401).json({
            error: verification.error || 'Invalid RMASIN token',
            error_code: verification.error_code,
          });
        }

        if (requiredScopes && requiredScopes.length > 0) {
          const granted = verification.scopes || [];
          const hasAllScopes = requiredScopes.every((scope) => granted.includes(scope));
          if (!hasAllScopes) {
            return res.status(403).json({
              error: 'Forbidden: Insufficient RMASIN token scopes',
              required: requiredScopes,
              granted,
            });
          }
        }

        req.rmasinUser = {
          identity_id: verification.identity_id!,
          app_id: verification.app_id || this.config.appId,
          brand: verification.brand || this.config.brand,
          scopes: verification.scopes || [],
          profile: verification.profile,
          public_profile: verification.public_profile,
          citizen_profile: verification.citizen_profile,
          entity_profile: verification.entity_profile,
          expires_at: verification.expires_at,
          latency_ms: verification.latency_ms,
        };

        return next();
      } catch (err) {
        return next(err);
      }
    };
  }

  /**
   * Resolves a strictly PUB-visible profile dossier across Citizens, Institutions,
   * Assets, AI Agents, NPCs, and Systems by RSID or @username / handle.
   */
  public async getPublicProfile(identifier: string): Promise<PublicIdentityRecord | null> {
    const clean = String(identifier || '').trim();
    if (!clean) return null;
    try {
      const response = await fetchWithTimeout(this.config.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-rmiasin-app-id': this.config.appId,
          'x-rmiasin-sdk-version': SDK_VERSION,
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
   * Searches the Sovereign Public Directory across all 6 entity classes.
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
          'x-rmiasin-app-id': this.config.appId,
          'x-rmiasin-sdk-version': SDK_VERSION,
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
}

export {
  DATABASE_SCHEMAS,
  INTEGRATION_GUIDE,
  prepareForAppDatabase,
  normalizeEpochMs,
  resolveSessionExpiresAtMs,
  SOVEREIGN_GATEWAYS,
  SOVEREIGN_CONSENT_SCOPES,
  detectKeyBrand,
  detectKeyBrandOrNull,
  detectAppIdBrand,
  detectAppIdBrandOrNull,
  validateApiKeyFormat,
  validateRsidFormat,
} from './index';
export type {
  ConnectionVerificationResult,
  BrandGatewayConfig,
  SovereignApiKeyType,
  SovereignBrand,
  ConsentScope,
  StandardConsentScope,
  SovereignConsentScopeMeta,
  PublicIdentityRecord,
  PublicSearchResponse,
  RmasinAuthResponse,
  RmasinIdentityClaims,
  TelemetryEventPayload,
  AppTelemetryMetrics,
} from './index';
