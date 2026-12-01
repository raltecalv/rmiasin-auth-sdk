import React from 'react';
import { RmasinClient, SDK_VERSION, SESSION_CHANGED_EVENT, resolveSessionExpiresAtMs, validateRsidFormat, SOVEREIGN_GATEWAYS, SOVEREIGN_CONSENT_SCOPES, DATABASE_SCHEMAS, INTEGRATION_GUIDE, prepareForAppDatabase, type RmasinConfig, type RmasinAuthResponse, type RmasinIdentityClaims, type RmasinAppStoredUser, type LoginOptions, type ConsentScope, type StandardConsentScope, type SovereignConsentScopeMeta, type PublicIdentityRecord, type PublicSearchResponse, type SovereignBrand, type SovereignApiKeyType, type BrandGatewayConfig, type TelemetryEventPayload, type AppTelemetryMetrics, type ConnectionVerificationResult } from './index';
export interface UseRmasinAuthOptions extends RmasinConfig {
}
export interface UseRmasinAuthReturn {
    client: RmasinClient;
    session: RmasinAuthResponse | null;
    user: RmasinAuthResponse['identity'] | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    error: string | null;
    brand: SovereignBrand;
    loginWithPopup: (options?: LoginOptions) => Promise<RmasinAuthResponse>;
    loginWithRedirect: (options?: LoginOptions) => void;
    logout: () => void;
    verifyConnection: () => Promise<ConnectionVerificationResult>;
    verifyRsid: (rsid: string) => Promise<{
        validFormat: boolean;
        found: boolean;
        rsidDisplay?: string;
        error?: string;
    }>;
    getPublicProfile: (identifier: string) => Promise<PublicIdentityRecord | null>;
    searchPublicProfiles: (query?: string, options?: {
        identityClass?: string;
        limit?: number;
    }) => Promise<PublicSearchResponse>;
    recordTelemetryEvent: (payload: TelemetryEventPayload) => Promise<boolean>;
    getMetrics: () => Promise<AppTelemetryMetrics | null>;
}
export interface RmasinAuthProviderProps extends UseRmasinAuthOptions {
    children: React.ReactNode;
}
/**
 * Optional React context provider that shares authenticated RMASIN session state
 * across all nested components (`useRmasinAuth` and `<RmasinLoginButton />`).
 */
export declare const RmasinAuthProvider: React.FC<RmasinAuthProviderProps>;
export declare function useRmasinAuth(config?: UseRmasinAuthOptions): UseRmasinAuthReturn;
export interface RmasinLoginButtonProps {
    appId: string;
    brand?: SovereignBrand;
    portalUrl?: string;
    apiUrl?: string;
    redirectUri?: string;
    storagePrefix?: string;
    scopes?: ConsentScope[];
    onSuccess?: (auth: RmasinAuthResponse) => void;
    onError?: (error: Error) => void;
    theme?: 'sovereign-dark' | 'terracotta' | 'verdigris' | 'minimal-light' | 'raltecalv-gold' | 'celestial-blue';
    size?: 'sm' | 'md' | 'lg';
    mode?: 'popup' | 'redirect';
    className?: string;
    label?: string;
    showIcon?: boolean;
}
export declare const RmasinLoginButton: React.FC<RmasinLoginButtonProps>;
export { RmasinClient, SDK_VERSION, SOVEREIGN_GATEWAYS, SOVEREIGN_CONSENT_SCOPES, DATABASE_SCHEMAS, INTEGRATION_GUIDE, prepareForAppDatabase, validateRsidFormat, resolveSessionExpiresAtMs, SESSION_CHANGED_EVENT, };
export type { RmasinConfig, RmasinAuthResponse, RmasinIdentityClaims, RmasinAppStoredUser, LoginOptions, ConsentScope, StandardConsentScope, SovereignConsentScopeMeta, PublicIdentityRecord, PublicSearchResponse, SovereignBrand, SovereignApiKeyType, BrandGatewayConfig, TelemetryEventPayload, AppTelemetryMetrics, ConnectionVerificationResult, };
//# sourceMappingURL=react.d.ts.map