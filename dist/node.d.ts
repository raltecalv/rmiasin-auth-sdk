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
import type { RmasinAuthResponse, ConsentScope, PublicIdentityRecord, PublicSearchResponse, SovereignBrand, TelemetryEventPayload, AppTelemetryMetrics, ConnectionVerificationResult, BrandGatewayConfig } from './index';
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
export declare const SDK_VERSION = "5.1.0";
export declare const DEFAULT_PORTAL_URL = "https://rmiasin.raltecalv.com";
export declare const DEFAULT_API_URL = "https://axabpwxfvqsjpyvevaeg.supabase.co/functions/v1/extension-api";
export declare class RmasinServer {
    private config;
    private verificationCache;
    constructor(config: RmasinServerConfig);
    /**
     * Returns current configured Brand
     */
    getBrand(): SovereignBrand;
    /**
     * Returns dedicated gateway configuration for the current brand
     */
    getBrandGateway(): BrandGatewayConfig;
    /**
     * Clears in-memory verified token cache
     */
    clearTokenCache(): void;
    /**
     * Helper to format verified token claims into a normalized record ready for insertion
     * into your application's private user database.
     */
    toAppDatabaseRecord(verification: VerifyTokenResult): {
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
    } | null;
    /**
     * Emits a telemetry verification event to the enclave gateway.
     * Telemetry streams live directly to your Developer App Dashboard.
     */
    recordTelemetryEvent(payload: TelemetryEventPayload): Promise<boolean>;
    /**
     * Fetches real-time application metrics from the sovereign registry.
     */
    getAppMetrics(): Promise<AppTelemetryMetrics | null>;
    /**
     * Exchanges an OAuth redirect authorization code (and optional PKCE code_verifier / state) on the backend.
     */
    exchangeAuthorizationCode(code: string, codeVerifier?: string, redirectUri?: string, state?: string): Promise<(Partial<RmasinAuthResponse> & {
        valid: boolean;
        error?: string;
        error_code?: string;
    })>;
    /**
     * Verifies a client-presented consent token with the RMIASIN Extension API.
     * Uses a bounded short-TTL in-memory cache keyed by SHA-256 hash of the token
     * and fails closed on soft-error HTTP 200 payloads or expired timestamps.
     */
    verifyConsentToken(consentTokenId: string): Promise<VerifyTokenResult>;
    /**
     * Look up RSID format and registry presence
     */
    verifyRsid(rsid: string): Promise<{
        validFormat: boolean;
        found: boolean;
        rsidDisplay?: string;
        error?: string;
    }>;
    /**
     * Verifies live connection and partner API credentials against the sovereign enclave gateway.
     * Fails closed if gateway verification fails or returns non-JSON.
     */
    verifyConnection(): Promise<ConnectionVerificationResult>;
    /**
     * Express / Connect middleware for protecting backend endpoints
     */
    middleware(requiredScopes?: ConsentScope[]): (req: RmasinAuthenticatedRequest | any, res: any, next: any) => Promise<any>;
    /**
     * Resolves a strictly PUB-visible profile dossier across Citizens, Institutions,
     * Assets, AI Agents, NPCs, and Systems by RSID or @username / handle.
     */
    getPublicProfile(identifier: string): Promise<PublicIdentityRecord | null>;
    /**
     * Searches the Sovereign Public Directory across all 6 entity classes.
     */
    searchPublicProfiles(query?: string, options?: {
        identityClass?: string;
        limit?: number;
    }): Promise<PublicSearchResponse>;
}
export { DATABASE_SCHEMAS, INTEGRATION_GUIDE, prepareForAppDatabase, normalizeEpochMs, resolveSessionExpiresAtMs, SOVEREIGN_GATEWAYS, SOVEREIGN_CONSENT_SCOPES, detectKeyBrand, detectKeyBrandOrNull, detectAppIdBrand, detectAppIdBrandOrNull, validateApiKeyFormat, validateRsidFormat, } from './index';
export type { ConnectionVerificationResult, BrandGatewayConfig, SovereignApiKeyType, SovereignBrand, ConsentScope, StandardConsentScope, SovereignConsentScopeMeta, PublicIdentityRecord, PublicSearchResponse, RmasinAuthResponse, RmasinIdentityClaims, TelemetryEventPayload, AppTelemetryMetrics, } from './index';
//# sourceMappingURL=node.d.ts.map