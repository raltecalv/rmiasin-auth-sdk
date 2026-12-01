import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  RmasinClient,
  SDK_VERSION,
  SESSION_CHANGED_EVENT,
  resolveSessionExpiresAtMs,
  validateRsidFormat,
  SOVEREIGN_GATEWAYS,
  SOVEREIGN_CONSENT_SCOPES,
  DATABASE_SCHEMAS,
  INTEGRATION_GUIDE,
  prepareForAppDatabase,
  type RmasinConfig,
  type RmasinAuthResponse,
  type RmasinIdentityClaims,
  type RmasinAppStoredUser,
  type LoginOptions,
  type ConsentScope,
  type StandardConsentScope,
  type SovereignConsentScopeMeta,
  type PublicIdentityRecord,
  type PublicSearchResponse,
  type SovereignBrand,
  type SovereignApiKeyType,
  type BrandGatewayConfig,
  type TelemetryEventPayload,
  type AppTelemetryMetrics,
  type ConnectionVerificationResult,
} from './index';

const MAX_TIMEOUT_MS = 2_147_483_647;

export interface UseRmasinAuthOptions extends RmasinConfig {}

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
  verifyRsid: (rsid: string) => Promise<{ validFormat: boolean; found: boolean; rsidDisplay?: string; error?: string }>;
  getPublicProfile: (identifier: string) => Promise<PublicIdentityRecord | null>;
  searchPublicProfiles: (
    query?: string,
    options?: { identityClass?: string; limit?: number }
  ) => Promise<PublicSearchResponse>;
  recordTelemetryEvent: (payload: TelemetryEventPayload) => Promise<boolean>;
  getMetrics: () => Promise<AppTelemetryMetrics | null>;
}

const RmasinAuthContext = createContext<UseRmasinAuthReturn | null>(null);

function useRmasinAuthController(config: UseRmasinAuthOptions): UseRmasinAuthReturn {
  const scopesKey = (config.scopes || []).join(' ');

  const client = useMemo(
    () =>
      new RmasinClient({
        appId: config.appId,
        brand: config.brand,
        portalUrl: config.portalUrl,
        apiUrl: config.apiUrl,
        redirectUri: config.redirectUri,
        scopes: config.scopes,
        storagePrefix: config.storagePrefix,
      }),
    [
      config.appId,
      config.brand,
      config.portalUrl,
      config.apiUrl,
      config.redirectUri,
      config.storagePrefix,
      scopesKey,
    ]
  );

  const [session, setSession] = useState<RmasinAuthResponse | null>(() => client.getSession());
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timerEpoch, setTimerEpoch] = useState(0);
  const handledRedirectSearchRef = useRef<string | null>(null);

  // Sync session, attach expiry re-arming timer, cross-tab storage listener, custom session event listener, and visibility listener
  useEffect(() => {
    const syncSession = () => {
      const current = client.getSession();
      setSession((prev) => {
        if (!prev && !current) return prev;
        if (
          prev &&
          current &&
          (prev.consent_token_id || prev.token) === (current.consent_token_id || current.token) &&
          prev.identity?.expires_at === current.identity?.expires_at
        ) {
          return prev;
        }
        return current;
      });
    };

    syncSession();

    let timer: ReturnType<typeof setTimeout> | undefined;
    const active = client.getSession();
    if (active) {
      const expiresAtMs = resolveSessionExpiresAtMs(active);
      if (expiresAtMs !== null) {
        const remaining = expiresAtMs - Date.now();
        if (remaining <= 0) {
          client.logout();
          setSession(null);
        } else if (remaining > MAX_TIMEOUT_MS) {
          // Re-arm once the 24.8-day 32-bit timer ceiling elapses
          timer = setTimeout(() => setTimerEpoch((n) => n + 1), MAX_TIMEOUT_MS);
        } else {
          timer = setTimeout(syncSession, remaining + 25);
        }
      }
    }

    const storageKey = `${client.getStoragePrefix()}_session`;
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key === storageKey) {
        syncSession();
      }
    };
    const onSessionChanged = (e: Event) => {
      const detail = (e as CustomEvent<{ storagePrefix?: string }>).detail;
      if (!detail?.storagePrefix || detail.storagePrefix === client.getStoragePrefix()) {
        syncSession();
      }
    };
    const onVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        syncSession();
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('storage', onStorage);
      window.addEventListener(SESSION_CHANGED_EVENT, onSessionChanged);
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibility);
    }

    return () => {
      if (timer) clearTimeout(timer);
      if (typeof window !== 'undefined') {
        window.removeEventListener('storage', onStorage);
        window.removeEventListener(SESSION_CHANGED_EVENT, onSessionChanged);
      }
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibility);
      }
    };
  }, [client, session?.token, session?.consent_token_id, session?.identity?.expires_at, timerEpoch]);

  // Automatically process OAuth redirect callback once if present in URL query string
  // (safe across sibling unprovided hooks and React StrictMode double-mounts via client callback coalescing)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const search = window.location.search;
    if (!search || handledRedirectSearchRef.current === search) return;

    const params = client.parseRedirectParams();
    if (!params.state || (!params.code && !params.consent_token_id && !params.token && !params.error)) {
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    client
      .handleRedirectCallback()
      .then((authRes) => {
        if (!cancelled) {
          handledRedirectSearchRef.current = search;
          if (authRes) {
            setSession(authRes);
          }
        }
      })
      .catch((err) => {
        if (!cancelled) {
          handledRedirectSearchRef.current = search;
          setError(err instanceof Error ? err.message : 'Redirect authentication failed');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [client]);

  const loginWithPopup = useCallback(
    async (options?: LoginOptions) => {
      setIsLoading(true);
      setError(null);
      try {
        const result = await client.loginWithPopup(options);
        setSession(result);
        return result;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Login failed';
        setError(msg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [client]
  );

  const loginWithRedirect = useCallback(
    (options?: LoginOptions) => {
      client.loginWithRedirect(options);
    },
    [client]
  );

  const logout = useCallback(() => {
    client.logout();
    setSession(null);
    setError(null);
  }, [client]);

  const recordTelemetryEvent = useCallback(
    (payload: TelemetryEventPayload) => {
      return client.recordEvent(payload);
    },
    [client]
  );

  const getMetrics = useCallback(() => {
    return client.getMetrics();
  }, [client]);

  const verifyConnection = useCallback(() => {
    return client.verifyConnection();
  }, [client]);

  const verifyRsid = useCallback(
    (rsid: string) => {
      return client.verifyRsid(rsid);
    },
    [client]
  );

  const getPublicProfile = useCallback(
    (identifier: string) => {
      return client.getPublicProfile(identifier);
    },
    [client]
  );

  const searchPublicProfiles = useCallback(
    (query?: string, options?: { identityClass?: string; limit?: number }) => {
      return client.searchPublicProfiles(query, options);
    },
    [client]
  );

  return {
    client,
    session,
    user: session?.identity ?? null,
    isAuthenticated: Boolean(session),
    isLoading,
    error,
    brand: client.getBrand(),
    loginWithPopup,
    loginWithRedirect,
    logout,
    verifyConnection,
    verifyRsid,
    getPublicProfile,
    searchPublicProfiles,
    recordTelemetryEvent,
    getMetrics,
  };
}

export interface RmasinAuthProviderProps extends UseRmasinAuthOptions {
  children: React.ReactNode;
}

/**
 * Optional React context provider that shares authenticated RMASIN session state
 * across all nested components (`useRmasinAuth` and `<RmasinLoginButton />`).
 */
export const RmasinAuthProvider: React.FC<RmasinAuthProviderProps> = ({ children, ...config }) => {
  const value = useRmasinAuthController(config);
  return <RmasinAuthContext.Provider value={value}>{children}</RmasinAuthContext.Provider>;
};

export function useRmasinAuth(config?: UseRmasinAuthOptions): UseRmasinAuthReturn {
  const ctx = useContext(RmasinAuthContext);
  if (
    ctx &&
    (!config ||
      (ctx.client.getAppId() === config.appId &&
        (!config.storagePrefix || ctx.client.getStoragePrefix() === config.storagePrefix)))
  ) {
    return ctx;
  }
  if (!config) {
    throw new Error(
      '[RMASIN React SDK] useRmasinAuth() requires config unless wrapped in <RmasinAuthProvider>.'
    );
  }
  return useRmasinAuthController(config);
}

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

export const RmasinLoginButton: React.FC<RmasinLoginButtonProps> = ({
  appId,
  brand,
  portalUrl,
  apiUrl,
  redirectUri,
  storagePrefix,
  scopes = ['identity.rsid_only', 'trust_tier.read'],
  onSuccess,
  onError,
  theme = 'sovereign-dark',
  size = 'md',
  mode = 'popup',
  className = '',
  label,
  showIcon = true,
}) => {
  const { loginWithPopup, loginWithRedirect, isLoading } = useRmasinAuth({
    appId,
    brand,
    portalUrl,
    apiUrl,
    redirectUri,
    storagePrefix,
    scopes,
  });

  const handleClick = async () => {
    if (isLoading) return;
    const loginOpts: LoginOptions = {
      brand,
      redirectUri,
      scopes,
    };
    try {
      if (mode === 'popup') {
        const result = await loginWithPopup(loginOpts);
        onSuccess?.(result);
      } else {
        loginWithRedirect(loginOpts);
      }
    } catch (err) {
      onError?.(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const themeStyles = {
    'sovereign-dark': {
      backgroundColor: '#0a0d0c',
      color: '#e4ebe6',
      border: '1px solid #23352b',
      boxShadow: '0 2px 6px rgba(0,0,0,0.4)',
    },
    terracotta: {
      backgroundColor: '#cf5a36',
      color: '#ffffff',
      border: '1px solid #b34a29',
      boxShadow: '0 2px 6px rgba(207, 90, 54, 0.3)',
    },
    verdigris: {
      backgroundColor: '#1c7c64',
      color: '#ffffff',
      border: '1px solid #135d4a',
      boxShadow: '0 2px 6px rgba(28, 124, 100, 0.3)',
    },
    'minimal-light': {
      backgroundColor: '#f5f7f6',
      color: '#131c17',
      border: '1px solid #cbd5cf',
      boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
    },
    'raltecalv-gold': {
      backgroundColor: '#18140c',
      color: '#fbbf24',
      border: '1px solid #92400e',
      boxShadow: '0 2px 6px rgba(217, 119, 6, 0.2)',
    },
    'celestial-blue': {
      backgroundColor: '#0c1726',
      color: '#60a5fa',
      border: '1px solid #1e3a8a',
      boxShadow: '0 2px 6px rgba(37, 99, 235, 0.2)',
    },
  }[theme];

  const sizeStyles = {
    sm: { padding: '6px 12px', fontSize: '11px', height: '32px' },
    md: { padding: '10px 18px', fontSize: '13px', height: '42px' },
    lg: { padding: '14px 24px', fontSize: '15px', height: '50px' },
  }[size];

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isLoading}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        fontWeight: 600,
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
        borderRadius: '2px',
        cursor: isLoading ? 'wait' : 'pointer',
        transition: 'all 0.15s ease-in-out',
        letterSpacing: '0.04em',
        textTransform: 'uppercase',
        opacity: isLoading ? 0.7 : 1,
        ...themeStyles,
        ...sizeStyles,
      }}
      className={`rmasin-login-btn ${className}`}
    >
      {showIcon && (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ flexShrink: 0 }}
        >
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      )}
      <span>{isLoading ? 'Connecting…' : label || 'Log in with RMASIN'}</span>
    </button>
  );
};

export {
  RmasinClient,
  SDK_VERSION,
  SOVEREIGN_GATEWAYS,
  SOVEREIGN_CONSENT_SCOPES,
  DATABASE_SCHEMAS,
  INTEGRATION_GUIDE,
  prepareForAppDatabase,
  validateRsidFormat,
  resolveSessionExpiresAtMs,
  SESSION_CHANGED_EVENT,
};

export type {
  RmasinConfig,
  RmasinAuthResponse,
  RmasinIdentityClaims,
  RmasinAppStoredUser,
  LoginOptions,
  ConsentScope,
  StandardConsentScope,
  SovereignConsentScopeMeta,
  PublicIdentityRecord,
  PublicSearchResponse,
  SovereignBrand,
  SovereignApiKeyType,
  BrandGatewayConfig,
  TelemetryEventPayload,
  AppTelemetryMetrics,
  ConnectionVerificationResult,
};
