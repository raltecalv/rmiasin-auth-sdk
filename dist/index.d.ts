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
export declare const SDK_VERSION = "5.1.0";
export declare const PROTOCOL_VERSION = "5.1.0";
export declare const OFFICIAL_PORTAL_URL = "https://rmiasin.raltecalv.com";
export declare const SESSION_CHANGED_EVENT = "rmiasin:session-changed";
export declare const UUID_REGEX: RegExp;
export declare function isUuidString(value: string): boolean;
export declare function buildRegisteredAppsPublicRestFilter(appId: string): string;
export type SovereignBrand = 'RALTECALV' | 'RMIASIN' | 'CELESTIAL';
export type SovereignApiKeyType = 'RALTECALV_LIVE' | 'RMIASIN_LIVE' | 'CELESTIAL_LIVE' | 'RALTECALV_TEST' | 'RMIASIN_TEST' | 'CELESTIAL_TEST';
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
export declare const SOVEREIGN_GATEWAYS: Record<SovereignBrand, BrandGatewayConfig>;
/**
 * Returns the Sovereign Brand matching a recognized API key prefix, or null if unrecognized.
 */
export declare function detectKeyBrandOrNull(apiKey: string): SovereignBrand | null;
/**
 * Automatically detects the Sovereign Brand from an API Secret Key's prefix.
 */
export declare function detectKeyBrand(apiKey: string): SovereignBrand;
/**
 * Returns the Sovereign Brand matching a recognized App ID prefix, or null if unrecognized.
 */
export declare function detectAppIdBrandOrNull(appId: string): SovereignBrand | null;
/**
 * Automatically detects the Sovereign Brand from an App ID prefix.
 */
export declare function detectAppIdBrand(appId: string): SovereignBrand;
/**
 * Validates the format and brand namespace of any presented sovereign API key.
 */
export declare function validateApiKeyFormat(apiKey: string, expectedBrand?: SovereignBrand): {
    valid: boolean;
    brand: SovereignBrand;
    keyType: SovereignApiKeyType;
    prefix: string;
    error?: string;
};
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
export type StandardConsentScope = 'identity.rsid_only' | 'identity.class_only' | 'trust_tier.read' | 'entity.status' | 'lifecycle.status_read' | 'biometric.status_read' | 'profile.identity.read' | 'contact.email_only' | 'geography.country_only' | 'profile.origin.read' | 'profile.preferences.read' | 'profile.contacts.read' | 'profile.affiliations.read' | 'profile.pearlmind.read' | 'profile.security.read' | 'citizen_profile.read' | 'rchain.address.derive' | 'telemetry.events.write' | 'enclave.proof.verify' | 'interop.federation_session';
export type ConsentScope = StandardConsentScope | string;
export interface SovereignConsentScopeMeta {
    code: StandardConsentScope;
    description: string;
    category: 'core' | 'profile' | 'auxiliary';
}
export declare const SOVEREIGN_CONSENT_SCOPES: SovereignConsentScopeMeta[];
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
    identity_class: 'CITIZEN' | 'INDIVIDUAL' | 'INSTITUTION' | 'ASSET' | 'DEVICE' | 'NPC' | 'NONPLAYABLECHARACTER' | 'SYSTEM' | 'AI_AGENT' | 'AIAGENT' | string;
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
    event: 'SDK_TOKEN_VERIFIED' | 'CONSENT_GRANTED' | 'APP_SESSION_REFRESHED' | 'FAILED_VALIDATION' | 'API_RATE_LIMIT_CHECK' | 'SDK_PLAYGROUND_AUTH_TEST' | string;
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
export declare const DEFAULT_PORTAL_URL = "https://rmiasin.raltecalv.com";
export declare const DEFAULT_API_URL = "https://axabpwxfvqsjpyvevaeg.supabase.co/functions/v1/extension-api";
/**
 * Pure TypeScript synchronous RFC 6234 SHA-256 digest helper so synchronous S256
 * PKCE challenges never stall window.open() user-gesture call stacks.
 */
export declare function sha256BytesSync(data: Uint8Array): Uint8Array;
export declare function sha256HexSync(input: string): string;
export declare function toBase64Url(bytes: Uint8Array): string;
/**
 * Shared fetch wrapper enforcing a 10-second timeout so stalled gateways cannot hang routes.
 */
export declare function fetchWithTimeout(url: string, init?: RequestInit, timeoutMs?: number): Promise<Response>;
/**
 * Normalizes any numeric timestamp (Unix seconds or milliseconds, including 0) or ISO-8601 date string
 * into epoch milliseconds. Returns null if unparseable or unset.
 */
export declare function normalizeEpochMs(raw: unknown): number | null;
/**
 * Resolves the authoritative expiration timestamp (epoch ms) for an RmasinAuthResponse,
 * handling ms, Unix seconds, zero timestamps, ISO-8601 strings, and `expires_in` + `issued_at` fallbacks.
 */
export declare function resolveSessionExpiresAtMs(session: Partial<RmasinAuthResponse> | null | undefined): number | null;
/**
 * Helper to prepare credentials fetched from RMASIN for persistence in your application's database.
 * The sovereign RMIASIN registry does not host your app's user records; you must save this payload
 * to your application's user table (e.g. db.users.upsert(...)).
 */
export declare function prepareForAppDatabase(auth: RmasinAuthResponse): RmasinAppStoredUser;
export declare class RmasinClient {
    private config;
    constructor(config: RmasinConfig);
    getBrandGateway(): BrandGatewayConfig;
    getBrand(): SovereignBrand;
    getAppId(): string;
    getStoragePrefix(): string;
    /**
     * Generates a cryptographic PKCE verifier and RFC 7636 S256 challenge synchronously.
     */
    generatePkcePair(): {
        verifier: string;
        challenge: string;
    };
    /**
     * Asynchronous PKCE pair generator using Web Crypto crypto.subtle.digest('SHA-256').
     */
    generatePkcePairAsync(): Promise<{
        verifier: string;
        challenge: string;
    }>;
    /**
     * Generates cryptographically random OAuth state using Web Crypto.
     */
    generateState(): string;
    /**
     * Constructs the Sovereign Authentication URL for RMASIN with S256 PKCE challenge.
     */
    getAuthUrl(options?: LoginOptions): {
        url: string;
        state: string;
        verifier: string;
        challenge: string;
    };
    /**
     * Async variant using Web Crypto subtle.digest for PKCE challenge derivation.
     */
    getAuthUrlAsync(options?: LoginOptions): Promise<{
        url: string;
        state: string;
        verifier: string;
        challenge: string;
    }>;
    /**
     * Registers the S256 PKCE challenge with the enclave gateway so server-side code exchange can verify it.
     */
    registerPkceChallenge(state: string, challenge: string, redirectUri?: string): Promise<boolean>;
    /**
     * Initiate "Log In with RMASIN" via a secure browser popup window.
     * Enforces strict portal origin checks, mandatory OAuth state equality,
     * complete listener cleanup, and configurable timeout protection.
     */
    loginWithPopup(options?: LoginOptions): Promise<RmasinAuthResponse>;
    /**
     * Redirect user to RMASIN Sovereign Consent Portal
     */
    loginWithRedirect(options?: LoginOptions): void;
    /**
     * Synchronously inspects URL query parameters from an OAuth redirect without mutating storage.
     */
    parseRedirectParams(): {
        code: string | null;
        token: string | null;
        consent_token_id: string | null;
        state: string | null;
        error: string | null;
        rsid: string | null;
        scopes: string[];
        app_id: string | null;
        brand: string | null;
    };
    /**
     * Exchanges a redirect authorization code (and PKCE verifier) for an active RmasinAuthResponse
     * via the Sovereign Extension API, then persists the session.
     */
    exchangeCodeForSession(code: string, codeVerifier?: string, state?: string): Promise<RmasinAuthResponse>;
    /**
     * Validates redirect OAuth state strictly (clearing one-time sessionStorage state & verifier),
     * checks error params, exchanges the authorization code for a session, cleans sensitive query
     * params from the browser URL, and returns the authenticated RmasinAuthResponse (or null if no callback).
     */
    handleRedirectCallback(): Promise<RmasinAuthResponse | null>;
    /**
     * Emits a telemetry event directly to the app dashboard stream
     */
    recordEvent(event: TelemetryEventPayload): Promise<boolean>;
    /**
     * Look up Crockford Base32 RSID format and registry presence (public non-PII check)
     */
    verifyRsid(rsid: string): Promise<{
        validFormat: boolean;
        found: boolean;
        rsidDisplay?: string;
        error?: string;
    }>;
    /**
     * Fetches real-time public telemetry metrics for this registered application
     */
    getMetrics(): Promise<AppTelemetryMetrics | null>;
    /**
     * Verifies public application reachability from browser code without handling API secrets.
     * For server API key validation, always use RmasinServer.verifyConnection() on your backend.
     */
    verifyConnection(): Promise<ConnectionVerificationResult>;
    /**
     * Builds a shareable public directory URL for an RSID or @username/@handle.
     */
    getShareableProfileUrl(identifier: string, baseUrl?: string): string;
    /**
     * Fetches strictly PUB-visible public dossier data for any Citizen, Institution,
     * Asset, AI Agent, NPC, or System by RSID or @username / reserved handle.
     * No API secret is required; PRV/ADM/CON-only fields are never returned.
     */
    getPublicProfile(identifier: string): Promise<PublicIdentityRecord | null>;
    /**
     * Searches the Sovereign Public Directory by RSID, @username, entity name,
     * or bio keyword across all 6 entity classes. Returns only PUB-visible fields.
     */
    searchPublicProfiles(query?: string, options?: {
        identityClass?: string;
        limit?: number;
    }): Promise<PublicSearchResponse>;
    private normalizeAuthResponse;
    private emitSessionChanged;
    /**
     * Normalize timestamps and persist active session safely in storage.
     */
    saveSession(response: RmasinAuthResponse): void;
    /**
     * Get active authenticated session if present and unexpired (handling ms, seconds, ISO strings, and boundary equality).
     */
    getSession(): RmasinAuthResponse | null;
    /**
     * Returns true if no valid unexpired session is active.
     */
    isTokenExpired(): boolean;
    /**
     * Returns milliseconds remaining until current session token expiration, or null if no active session/TTL.
     */
    getRemainingTtlMs(): number | null;
    /**
     * Clear local session and one-time redirect state.
     */
    logout(): void;
}
/**
 * Universal RSID validator supporting dynamic class prefixes
 * (RAI0-RAI9, RAC0-RAC9, RAN*, RAA*, RAS*, RAG*), legacy prefixes
 * (RAL, RMI, CEL), and Crockford Base32 bodies.
 */
export declare function validateRsidFormat(rsid: string): boolean;
/**
 * Authoritative Application Database Schemas for persisting authenticated RMIASIN users.
 */
export declare const DATABASE_SCHEMAS: {
    postgres: string;
    prisma: string;
    drizzle: string;
    mongodb: string;
};
/**
 * Step-by-Step Developer Integration Guide for adding Log In with RMASIN into external apps
 */
export declare const INTEGRATION_GUIDE: {
    title: string;
    version: string;
    portal_url: string;
    steps: ({
        step: number;
        name: string;
        description: string;
        notes: string;
        command?: undefined;
        example?: undefined;
    } | {
        step: number;
        name: string;
        description: string;
        command: string;
        notes?: undefined;
        example?: undefined;
    } | {
        step: number;
        name: string;
        description: string;
        example: string;
        notes?: undefined;
        command?: undefined;
    } | {
        step: number;
        name: string;
        description: string;
        notes?: undefined;
        command?: undefined;
        example?: undefined;
    })[];
};
//# sourceMappingURL=index.d.ts.map