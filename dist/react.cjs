"use strict";Object.defineProperty(exports, "__esModule", {value: true}); function _nullishCoalesce(lhs, rhsFn) { if (lhs != null) { return lhs; } else { return rhsFn(); } } function _optionalChain(ops) { let lastAccessLHS = undefined; let value = ops[0]; let i = 1; while (i < ops.length) { const op = ops[i]; const fn = ops[i + 1]; i += 2; if ((op === 'optionalAccess' || op === 'optionalCall') && value == null) { return undefined; } if (op === 'access' || op === 'optionalAccess') { lastAccessLHS = value; value = fn(value); } else if (op === 'call' || op === 'optionalCall') { value = fn((...args) => value.call(lastAccessLHS, ...args)); lastAccessLHS = undefined; } } return value; }










var _chunkUCALJZEKcjs = require('./chunk-UCALJZEK.cjs');

// src/react.tsx








var _react = require('react');
var _jsxruntime = require('react/jsx-runtime');
var MAX_TIMEOUT_MS = 2147483647;
var RmasinAuthContext = _react.createContext.call(void 0, null);
function useRmasinAuthController(config) {
  const scopesKey = (config.scopes || []).join(" ");
  const client = _react.useMemo.call(void 0, 
    () => new (0, _chunkUCALJZEKcjs.RmasinClient)({
      appId: config.appId,
      brand: config.brand,
      portalUrl: config.portalUrl,
      apiUrl: config.apiUrl,
      redirectUri: config.redirectUri,
      scopes: config.scopes,
      storagePrefix: config.storagePrefix
    }),
    [
      config.appId,
      config.brand,
      config.portalUrl,
      config.apiUrl,
      config.redirectUri,
      config.storagePrefix,
      scopesKey
    ]
  );
  const [session, setSession] = _react.useState.call(void 0, () => client.getSession());
  const [isLoading, setIsLoading] = _react.useState.call(void 0, false);
  const [error, setError] = _react.useState.call(void 0, null);
  const [timerEpoch, setTimerEpoch] = _react.useState.call(void 0, 0);
  const handledRedirectSearchRef = _react.useRef.call(void 0, null);
  _react.useEffect.call(void 0, () => {
    const syncSession = () => {
      const current = client.getSession();
      setSession((prev) => {
        if (!prev && !current) return prev;
        if (prev && current && (prev.consent_token_id || prev.token) === (current.consent_token_id || current.token) && _optionalChain([prev, 'access', _ => _.identity, 'optionalAccess', _2 => _2.expires_at]) === _optionalChain([current, 'access', _3 => _3.identity, 'optionalAccess', _4 => _4.expires_at])) {
          return prev;
        }
        return current;
      });
    };
    syncSession();
    let timer;
    const active = client.getSession();
    if (active) {
      const expiresAtMs = _chunkUCALJZEKcjs.resolveSessionExpiresAtMs.call(void 0, active);
      if (expiresAtMs !== null) {
        const remaining = expiresAtMs - Date.now();
        if (remaining <= 0) {
          client.logout();
          setSession(null);
        } else if (remaining > MAX_TIMEOUT_MS) {
          timer = setTimeout(() => setTimerEpoch((n) => n + 1), MAX_TIMEOUT_MS);
        } else {
          timer = setTimeout(syncSession, remaining + 25);
        }
      }
    }
    const storageKey = `${client.getStoragePrefix()}_session`;
    const onStorage = (e) => {
      if (!e.key || e.key === storageKey) {
        syncSession();
      }
    };
    const onSessionChanged = (e) => {
      const detail = e.detail;
      if (!_optionalChain([detail, 'optionalAccess', _5 => _5.storagePrefix]) || detail.storagePrefix === client.getStoragePrefix()) {
        syncSession();
      }
    };
    const onVisibility = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        syncSession();
      }
    };
    if (typeof window !== "undefined") {
      window.addEventListener("storage", onStorage);
      window.addEventListener(_chunkUCALJZEKcjs.SESSION_CHANGED_EVENT, onSessionChanged);
    }
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", onVisibility);
    }
    return () => {
      if (timer) clearTimeout(timer);
      if (typeof window !== "undefined") {
        window.removeEventListener("storage", onStorage);
        window.removeEventListener(_chunkUCALJZEKcjs.SESSION_CHANGED_EVENT, onSessionChanged);
      }
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibility);
      }
    };
  }, [client, _optionalChain([session, 'optionalAccess', _6 => _6.token]), _optionalChain([session, 'optionalAccess', _7 => _7.consent_token_id]), _optionalChain([session, 'optionalAccess', _8 => _8.identity, 'optionalAccess', _9 => _9.expires_at]), timerEpoch]);
  _react.useEffect.call(void 0, () => {
    if (typeof window === "undefined") return;
    const search = window.location.search;
    if (!search || handledRedirectSearchRef.current === search) return;
    const params = client.parseRedirectParams();
    if (!params.state || !params.code && !params.consent_token_id && !params.token && !params.error) {
      return;
    }
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    client.handleRedirectCallback().then((authRes) => {
      if (!cancelled) {
        handledRedirectSearchRef.current = search;
        if (authRes) {
          setSession(authRes);
        }
      }
    }).catch((err) => {
      if (!cancelled) {
        handledRedirectSearchRef.current = search;
        setError(err instanceof Error ? err.message : "Redirect authentication failed");
      }
    }).finally(() => {
      if (!cancelled) setIsLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [client]);
  const loginWithPopup = _react.useCallback.call(void 0, 
    async (options) => {
      setIsLoading(true);
      setError(null);
      try {
        const result = await client.loginWithPopup(options);
        setSession(result);
        return result;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Login failed";
        setError(msg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [client]
  );
  const loginWithRedirect = _react.useCallback.call(void 0, 
    (options) => {
      client.loginWithRedirect(options);
    },
    [client]
  );
  const logout = _react.useCallback.call(void 0, () => {
    client.logout();
    setSession(null);
    setError(null);
  }, [client]);
  const recordTelemetryEvent = _react.useCallback.call(void 0, 
    (payload) => {
      return client.recordEvent(payload);
    },
    [client]
  );
  const getMetrics = _react.useCallback.call(void 0, () => {
    return client.getMetrics();
  }, [client]);
  const verifyConnection = _react.useCallback.call(void 0, () => {
    return client.verifyConnection();
  }, [client]);
  const verifyRsid = _react.useCallback.call(void 0, 
    (rsid) => {
      return client.verifyRsid(rsid);
    },
    [client]
  );
  const getPublicProfile = _react.useCallback.call(void 0, 
    (identifier) => {
      return client.getPublicProfile(identifier);
    },
    [client]
  );
  const searchPublicProfiles = _react.useCallback.call(void 0, 
    (query, options) => {
      return client.searchPublicProfiles(query, options);
    },
    [client]
  );
  return {
    client,
    session,
    user: _nullishCoalesce(_optionalChain([session, 'optionalAccess', _10 => _10.identity]), () => ( null)),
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
    getMetrics
  };
}
var RmasinAuthProvider = ({ children, ...config }) => {
  const value = useRmasinAuthController(config);
  return /* @__PURE__ */ _jsxruntime.jsx.call(void 0, RmasinAuthContext.Provider, { value, children });
};
function useRmasinAuth(config) {
  const ctx = _react.useContext.call(void 0, RmasinAuthContext);
  if (ctx && (!config || ctx.client.getAppId() === config.appId && (!config.storagePrefix || ctx.client.getStoragePrefix() === config.storagePrefix))) {
    return ctx;
  }
  if (!config) {
    throw new Error(
      "[RMASIN React SDK] useRmasinAuth() requires config unless wrapped in <RmasinAuthProvider>."
    );
  }
  return useRmasinAuthController(config);
}
var RmasinLoginButton = ({
  appId,
  brand,
  portalUrl,
  apiUrl,
  redirectUri,
  storagePrefix,
  scopes = ["identity.rsid_only", "trust_tier.read"],
  onSuccess,
  onError,
  theme = "sovereign-dark",
  size = "md",
  mode = "popup",
  className = "",
  label,
  showIcon = true
}) => {
  const { loginWithPopup, loginWithRedirect, isLoading } = useRmasinAuth({
    appId,
    brand,
    portalUrl,
    apiUrl,
    redirectUri,
    storagePrefix,
    scopes
  });
  const handleClick = async () => {
    if (isLoading) return;
    const loginOpts = {
      brand,
      redirectUri,
      scopes
    };
    try {
      if (mode === "popup") {
        const result = await loginWithPopup(loginOpts);
        _optionalChain([onSuccess, 'optionalCall', _11 => _11(result)]);
      } else {
        loginWithRedirect(loginOpts);
      }
    } catch (err) {
      _optionalChain([onError, 'optionalCall', _12 => _12(err instanceof Error ? err : new Error(String(err)))]);
    }
  };
  const themeStyles = {
    "sovereign-dark": {
      backgroundColor: "#0a0d0c",
      color: "#e4ebe6",
      border: "1px solid #23352b",
      boxShadow: "0 2px 6px rgba(0,0,0,0.4)"
    },
    terracotta: {
      backgroundColor: "#cf5a36",
      color: "#ffffff",
      border: "1px solid #b34a29",
      boxShadow: "0 2px 6px rgba(207, 90, 54, 0.3)"
    },
    verdigris: {
      backgroundColor: "#1c7c64",
      color: "#ffffff",
      border: "1px solid #135d4a",
      boxShadow: "0 2px 6px rgba(28, 124, 100, 0.3)"
    },
    "minimal-light": {
      backgroundColor: "#f5f7f6",
      color: "#131c17",
      border: "1px solid #cbd5cf",
      boxShadow: "0 1px 3px rgba(0,0,0,0.1)"
    },
    "raltecalv-gold": {
      backgroundColor: "#18140c",
      color: "#fbbf24",
      border: "1px solid #92400e",
      boxShadow: "0 2px 6px rgba(217, 119, 6, 0.2)"
    },
    "celestial-blue": {
      backgroundColor: "#0c1726",
      color: "#60a5fa",
      border: "1px solid #1e3a8a",
      boxShadow: "0 2px 6px rgba(37, 99, 235, 0.2)"
    }
  }[theme];
  const sizeStyles = {
    sm: { padding: "6px 12px", fontSize: "11px", height: "32px" },
    md: { padding: "10px 18px", fontSize: "13px", height: "42px" },
    lg: { padding: "14px 24px", fontSize: "15px", height: "50px" }
  }[size];
  return /* @__PURE__ */ _jsxruntime.jsxs.call(void 0, 
    "button",
    {
      type: "button",
      onClick: handleClick,
      disabled: isLoading,
      style: {
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "8px",
        fontWeight: 600,
        fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
        borderRadius: "2px",
        cursor: isLoading ? "wait" : "pointer",
        transition: "all 0.15s ease-in-out",
        letterSpacing: "0.04em",
        textTransform: "uppercase",
        opacity: isLoading ? 0.7 : 1,
        ...themeStyles,
        ...sizeStyles
      },
      className: `rmasin-login-btn ${className}`,
      children: [
        showIcon && /* @__PURE__ */ _jsxruntime.jsxs.call(void 0, 
          "svg",
          {
            width: "16",
            height: "16",
            viewBox: "0 0 24 24",
            fill: "none",
            stroke: "currentColor",
            strokeWidth: "2",
            strokeLinecap: "round",
            strokeLinejoin: "round",
            style: { flexShrink: 0 },
            children: [
              /* @__PURE__ */ _jsxruntime.jsx.call(void 0, "path", { d: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" }),
              /* @__PURE__ */ _jsxruntime.jsx.call(void 0, "path", { d: "m9 12 2 2 4-4" })
            ]
          }
        ),
        /* @__PURE__ */ _jsxruntime.jsx.call(void 0, "span", { children: isLoading ? "Connecting\u2026" : label || "Log in with RMASIN" })
      ]
    }
  );
};














exports.DATABASE_SCHEMAS = _chunkUCALJZEKcjs.DATABASE_SCHEMAS; exports.INTEGRATION_GUIDE = _chunkUCALJZEKcjs.INTEGRATION_GUIDE; exports.RmasinAuthProvider = RmasinAuthProvider; exports.RmasinClient = _chunkUCALJZEKcjs.RmasinClient; exports.RmasinLoginButton = RmasinLoginButton; exports.SDK_VERSION = _chunkUCALJZEKcjs.SDK_VERSION; exports.SESSION_CHANGED_EVENT = _chunkUCALJZEKcjs.SESSION_CHANGED_EVENT; exports.SOVEREIGN_CONSENT_SCOPES = _chunkUCALJZEKcjs.SOVEREIGN_CONSENT_SCOPES; exports.SOVEREIGN_GATEWAYS = _chunkUCALJZEKcjs.SOVEREIGN_GATEWAYS; exports.prepareForAppDatabase = _chunkUCALJZEKcjs.prepareForAppDatabase; exports.resolveSessionExpiresAtMs = _chunkUCALJZEKcjs.resolveSessionExpiresAtMs; exports.useRmasinAuth = useRmasinAuth; exports.validateRsidFormat = _chunkUCALJZEKcjs.validateRsidFormat;
//# sourceMappingURL=react.cjs.map