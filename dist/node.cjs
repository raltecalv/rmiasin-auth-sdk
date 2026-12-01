"use strict";Object.defineProperty(exports, "__esModule", {value: true}); function _nullishCoalesce(lhs, rhsFn) { if (lhs != null) { return lhs; } else { return rhsFn(); } } function _optionalChain(ops) { let lastAccessLHS = undefined; let value = ops[0]; let i = 1; while (i < ops.length) { const op = ops[i]; const fn = ops[i + 1]; i += 2; if ((op === 'optionalAccess' || op === 'optionalCall') && value == null) { return undefined; } if (op === 'access' || op === 'optionalAccess') { lastAccessLHS = value; value = fn(value); } else if (op === 'call' || op === 'optionalCall') { value = fn((...args) => value.call(lastAccessLHS, ...args)); lastAccessLHS = undefined; } } return value; } var _class;















var _chunkUCALJZEKcjs = require('./chunk-UCALJZEK.cjs');

// src/node.ts
var SDK_VERSION = "5.1.0";
var DEFAULT_PORTAL_URL = "https://rmiasin.raltecalv.com";
var DEFAULT_API_URL = "https://axabpwxfvqsjpyvevaeg.supabase.co/functions/v1/extension-api";
var DEFAULT_TOKEN_CACHE_TTL_MS = 1e4;
var MAX_TOKEN_CACHE_ENTRIES = 1e3;
var RmasinServer = (_class = class {
  
  __init() {this.verificationCache = /* @__PURE__ */ new Map()}
  constructor(config) {;_class.prototype.__init.call(this);
    if (!config.appId || !config.apiKey) {
      throw new Error("[RMASIN Server SDK] Both appId and apiKey are required for server verification.");
    }
    const keyBrand = _chunkUCALJZEKcjs.detectKeyBrandOrNull.call(void 0, config.apiKey);
    const appBrand = _chunkUCALJZEKcjs.detectAppIdBrandOrNull.call(void 0, config.appId);
    if (!config.brand && keyBrand && appBrand && keyBrand !== appBrand) {
      throw new Error(
        `[RMASIN Server SDK] Brand mismatch: API key prefix indicates ${keyBrand} while appId indicates ${appBrand}.`
      );
    }
    const detectedBrand = _nullishCoalesce(_nullishCoalesce(_nullishCoalesce(config.brand, () => ( keyBrand)), () => ( appBrand)), () => ( "RALTECALV"));
    const keyCheck = _chunkUCALJZEKcjs.validateApiKeyFormat.call(void 0, config.apiKey, detectedBrand);
    if (!keyCheck.valid) {
      throw new Error(`[RMASIN Server SDK] ${keyCheck.error || "Invalid API key format."}`);
    }
    const gateway = _chunkUCALJZEKcjs.SOVEREIGN_GATEWAYS[detectedBrand] || _chunkUCALJZEKcjs.SOVEREIGN_GATEWAYS.RALTECALV;
    this.config = {
      appId: config.appId,
      apiKey: config.apiKey,
      brand: detectedBrand,
      portalUrl: (config.portalUrl || gateway.portalUrl).replace(/\/+$/, ""),
      apiUrl: (config.apiUrl || gateway.apiUrl).replace(/\/+$/, ""),
      autoTelemetry: _nullishCoalesce(config.autoTelemetry, () => ( true)),
      tokenCacheTtlMs: typeof config.tokenCacheTtlMs === "number" && config.tokenCacheTtlMs >= 0 ? config.tokenCacheTtlMs : DEFAULT_TOKEN_CACHE_TTL_MS
    };
  }
  /**
   * Returns current configured Brand
   */
  getBrand() {
    return this.config.brand;
  }
  /**
   * Returns dedicated gateway configuration for the current brand
   */
  getBrandGateway() {
    return _chunkUCALJZEKcjs.SOVEREIGN_GATEWAYS[this.config.brand] || _chunkUCALJZEKcjs.SOVEREIGN_GATEWAYS.RALTECALV;
  }
  /**
   * Clears in-memory verified token cache
   */
  clearTokenCache() {
    this.verificationCache.clear();
  }
  /**
   * Helper to format verified token claims into a normalized record ready for insertion
   * into your application's private user database.
   */
  toAppDatabaseRecord(verification) {
    if (!verification.valid || !verification.identity_id) return null;
    const prof = verification.profile || {};
    const rsidDisplay = String(prof.rsid_display || prof.rsid || verification.identity_id);
    const rsidCanonical = rsidDisplay.replace(/[^0-9A-Z]/gi, "").toUpperCase();
    return {
      rmiasin_identity_id: verification.identity_id,
      rsid_display: rsidDisplay,
      rsid_canonical: rsidCanonical,
      trust_tier: String(prof.trust_tier || "TIER_1"),
      identity_class: String(prof.identity_class || "CITIZEN"),
      identity_subclass: typeof prof.identity_subclass === "string" ? prof.identity_subclass : void 0,
      lifecycle_status: typeof prof.lifecycle_status === "string" ? prof.lifecycle_status : void 0,
      brand: String(verification.brand || this.config.brand),
      app_id: String(verification.app_id || this.config.appId),
      granted_scopes: (verification.scopes || []).map(String),
      contact_email: typeof prof.contact_email === "string" ? prof.contact_email : null,
      nation_of_operation: typeof prof.nation_of_operation === "string" ? prof.nation_of_operation : void 0,
      username: typeof prof.username === "string" ? prof.username : typeof prof.reserved_handle === "string" ? prof.reserved_handle : null,
      nickname: typeof prof.nickname === "string" ? prof.nickname : typeof prof.display_name === "string" ? prof.display_name : null,
      display_name: typeof prof.display_name === "string" ? prof.display_name : null,
      bio: typeof prof.bio === "string" ? prof.bio : null,
      description: typeof prof.description === "string" ? prof.description : null,
      profile_data: {
        ...prof,
        public_profile: verification.public_profile,
        citizen_profile: verification.citizen_profile,
        entity_profile: verification.entity_profile
      },
      verified_at: (/* @__PURE__ */ new Date()).toISOString()
    };
  }
  /**
   * Emits a telemetry verification event to the enclave gateway.
   * Telemetry streams live directly to your Developer App Dashboard.
   */
  async recordTelemetryEvent(payload) {
    try {
      const response = await _chunkUCALJZEKcjs.fetchWithTimeout.call(void 0, this.config.apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-rmiasin-app-id": this.config.appId,
          "x-rmiasin-api-key": this.config.apiKey,
          "x-rmiasin-sdk-version": SDK_VERSION
        },
        body: JSON.stringify({
          action: "record_event",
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
            ...payload.metadata || {}
          }
        })
      });
      return response.ok;
    } catch (e) {
      return false;
    }
  }
  /**
   * Fetches real-time application metrics from the sovereign registry.
   */
  async getAppMetrics() {
    try {
      const response = await _chunkUCALJZEKcjs.fetchWithTimeout.call(void 0, this.config.apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-rmiasin-app-id": this.config.appId,
          "x-rmiasin-api-key": this.config.apiKey,
          "x-rmiasin-sdk-version": SDK_VERSION
        },
        body: JSON.stringify({
          action: "get_metrics",
          app_id: this.config.appId,
          api_key: this.config.apiKey,
          sdk_version: SDK_VERSION
        })
      });
      if (!response.ok) return null;
      const text = await response.text();
      try {
        return JSON.parse(text);
      } catch (e2) {
        return null;
      }
    } catch (e3) {
      return null;
    }
  }
  /**
   * Exchanges an OAuth redirect authorization code (and optional PKCE code_verifier / state) on the backend.
   */
  async exchangeAuthorizationCode(code, codeVerifier, redirectUri, state) {
    if (!code || typeof code !== "string") {
      return { valid: false, error: "Authorization code is required", error_code: "MISSING_CODE" };
    }
    try {
      const response = await _chunkUCALJZEKcjs.fetchWithTimeout.call(void 0, this.config.apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-rmiasin-app-id": this.config.appId,
          "x-rmiasin-api-key": this.config.apiKey,
          "x-rmiasin-sdk-version": SDK_VERSION
        },
        body: JSON.stringify({
          action: "exchange_code",
          app_id: this.config.appId,
          api_key: this.config.apiKey,
          brand: this.config.brand,
          code,
          consent_token_id: code,
          code_verifier: codeVerifier,
          state,
          redirect_uri: redirectUri,
          sdk_version: SDK_VERSION
        })
      });
      const rawText = await response.text();
      let data;
      try {
        data = JSON.parse(rawText);
      } catch (e4) {
        return {
          valid: false,
          error: `Invalid JSON response from exchange_code (${response.status})`,
          error_code: "INVALID_GATEWAY_RESPONSE"
        };
      }
      if (!response.ok || data.valid === false || typeof data.error === "string") {
        return {
          valid: false,
          error: String(data.error || `Authorization code exchange failed (${response.status})`),
          error_code: typeof data.error_code === "string" ? data.error_code : void 0
        };
      }
      return {
        valid: true,
        ...data
      };
    } catch (err) {
      return {
        valid: false,
        error: err instanceof Error ? err.message : "Network error exchanging authorization code",
        error_code: "NETWORK_ERROR"
      };
    }
  }
  /**
   * Verifies a client-presented consent token with the RMIASIN Extension API.
   * Uses a bounded short-TTL in-memory cache keyed by SHA-256 hash of the token
   * and fails closed on soft-error HTTP 200 payloads or expired timestamps.
   */
  async verifyConsentToken(consentTokenId) {
    if (!consentTokenId || typeof consentTokenId !== "string") {
      return { valid: false, error: "consent_token_id is required" };
    }
    const cacheKey = this.config.tokenCacheTtlMs > 0 ? _chunkUCALJZEKcjs.sha256HexSync.call(void 0, `${this.config.appId}:${consentTokenId}`) : null;
    if (cacheKey) {
      const cached = this.verificationCache.get(cacheKey);
      if (cached) {
        if (Date.now() < cached.cacheExpiresAtMs && (cached.result.expires_at === void 0 || Date.now() < cached.result.expires_at)) {
          return cached.result;
        }
        this.verificationCache.delete(cacheKey);
      }
    }
    const start = Date.now();
    try {
      const endpoint = this.config.apiUrl;
      const response = await _chunkUCALJZEKcjs.fetchWithTimeout.call(void 0, endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-rmiasin-app-id": this.config.appId,
          "x-rmiasin-api-key": this.config.apiKey,
          "x-rmiasin-sdk-version": SDK_VERSION
        },
        body: JSON.stringify({
          action: "profile",
          app_id: this.config.appId,
          api_key: this.config.apiKey,
          consent_token_id: consentTokenId,
          sdk_version: SDK_VERSION
        })
      });
      const latencyMs = Date.now() - start;
      if (!response.ok) {
        const errText = await response.text();
        let parsedErr = null;
        try {
          parsedErr = JSON.parse(errText);
        } catch (e5) {
          parsedErr = null;
        }
        const errMessage = parsedErr && typeof parsedErr.error === "string" ? parsedErr.error : `Verification failed (${response.status}): ${errText}`;
        if (this.config.autoTelemetry) {
          await this.recordTelemetryEvent({
            event: "FAILED_VALIDATION",
            status: "FAILED",
            latency_ms: latencyMs,
            metadata: { error: errMessage, status_code: response.status }
          }).catch(() => {
          });
        }
        return {
          valid: false,
          latency_ms: latencyMs,
          error: errMessage,
          error_code: parsedErr && typeof parsedErr.error_code === "string" ? parsedErr.error_code : void 0
        };
      }
      const rawText = await response.text();
      let data;
      try {
        data = JSON.parse(rawText);
      } catch (e6) {
        const snippet = rawText.replace(/<[^>]*>/g, "").trim().slice(0, 120);
        return {
          valid: false,
          latency_ms: latencyMs,
          error: `Invalid response from verification gateway (${response.status}): ${snippet || "Expected JSON payload"}`,
          error_code: "INVALID_GATEWAY_RESPONSE"
        };
      }
      const expiresAtMs = _chunkUCALJZEKcjs.normalizeEpochMs.call(void 0, data.expires_at);
      const issuedAtMs = _chunkUCALJZEKcjs.normalizeEpochMs.call(void 0, data.issued_at);
      const isExpired = expiresAtMs !== null && Date.now() >= expiresAtMs;
      if (data.valid === false || typeof data.error === "string" || typeof data.identity_id !== "string" || !data.identity_id || isExpired) {
        const errMsg = isExpired ? "CONSENT_TOKEN_EXPIRED" : typeof data.error === "string" ? data.error : "Invalid or expired consent token payload";
        if (this.config.autoTelemetry) {
          await this.recordTelemetryEvent({
            event: "FAILED_VALIDATION",
            status: "FAILED",
            latency_ms: latencyMs,
            metadata: { error: errMsg, status_code: response.status, expired: isExpired }
          }).catch(() => {
          });
        }
        return {
          valid: false,
          expired: isExpired || void 0,
          expires_at: _nullishCoalesce(expiresAtMs, () => ( void 0)),
          issued_at: _nullishCoalesce(issuedAtMs, () => ( void 0)),
          latency_ms: latencyMs,
          error: errMsg,
          error_code: isExpired ? "CONSENT_TOKEN_EXPIRED" : typeof data.error_code === "string" ? data.error_code : void 0
        };
      }
      const prof = typeof data.profile === "object" && data.profile !== null ? data.profile : {};
      const rsid = String(prof.rsid_display || prof.rsid || data.identity_id || "");
      if (this.config.autoTelemetry) {
        await this.recordTelemetryEvent({
          event: "SDK_TOKEN_VERIFIED",
          status: "SUCCESS",
          rsid,
          latency_ms: latencyMs,
          metadata: {
            brand: this.config.brand,
            scopes: data.scopes
          }
        }).catch(() => {
        });
      }
      const verified = {
        valid: true,
        identity_id: data.identity_id,
        app_id: this.config.appId,
        brand: this.config.brand,
        scopes: Array.isArray(data.scopes) ? data.scopes : [],
        profile: prof,
        public_profile: typeof data.public_profile === "object" && data.public_profile !== null ? data.public_profile : typeof prof.public_profile === "object" && prof.public_profile !== null ? prof.public_profile : void 0,
        citizen_profile: typeof data.citizen_profile === "object" && data.citizen_profile !== null ? data.citizen_profile : void 0,
        entity_profile: typeof data.entity_profile === "object" && data.entity_profile !== null ? data.entity_profile : void 0,
        issued_at: _nullishCoalesce(issuedAtMs, () => ( void 0)),
        expires_at: _nullishCoalesce(expiresAtMs, () => ( void 0)),
        expired: false,
        latency_ms: latencyMs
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
            cacheExpiresAtMs: Date.now() + effectiveTtl
          });
        }
      }
      return verified;
    } catch (err) {
      const latencyMs = Date.now() - start;
      const errorMsg = err instanceof Error ? err.message : "Network error verifying RMASIN token";
      if (this.config.autoTelemetry) {
        await this.recordTelemetryEvent({
          event: "FAILED_VALIDATION",
          status: "FAILED",
          latency_ms: latencyMs,
          metadata: { error: errorMsg }
        }).catch(() => {
        });
      }
      return {
        valid: false,
        latency_ms: latencyMs,
        error: errorMsg
      };
    }
  }
  /**
   * Look up RSID format and registry presence
   */
  async verifyRsid(rsid) {
    try {
      const endpoint = this.config.apiUrl;
      const response = await _chunkUCALJZEKcjs.fetchWithTimeout.call(void 0, endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-rmiasin-sdk-version": SDK_VERSION
        },
        body: JSON.stringify({ action: "verify", rsid, sdk_version: SDK_VERSION })
      });
      const body = await response.text();
      let data;
      try {
        data = JSON.parse(body);
      } catch (e7) {
        const contentType = response.headers.get("content-type") || "unknown content type";
        return {
          validFormat: false,
          found: false,
          error: `RSID verification endpoint returned non-JSON (HTTP ${response.status}, ${contentType}). Check that apiUrl points to the deployed Supabase extension-api function, not the portal website.`
        };
      }
      if (!response.ok) {
        return {
          validFormat: false,
          found: false,
          error: String(data.error || `RSID verification failed with HTTP ${response.status}`)
        };
      }
      return {
        validFormat: Boolean(data.valid_format),
        found: Boolean(data.found),
        rsidDisplay: typeof data.rsid_display === "string" ? data.rsid_display : void 0
      };
    } catch (error) {
      return {
        validFormat: false,
        found: false,
        error: error instanceof Error ? error.message : "Network error verifying RSID"
      };
    }
  }
  /**
   * Verifies live connection and partner API credentials against the sovereign enclave gateway.
   * Fails closed if gateway verification fails or returns non-JSON.
   */
  async verifyConnection() {
    const startTime = Date.now();
    const endpoint = this.config.apiUrl;
    try {
      const response = await _chunkUCALJZEKcjs.fetchWithTimeout.call(void 0, endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-rmiasin-app-id": this.config.appId,
          "x-rmiasin-api-key": this.config.apiKey,
          "x-rmiasin-sdk-version": SDK_VERSION
        },
        body: JSON.stringify({
          action: "verify_connection",
          app_id: this.config.appId,
          api_key: this.config.apiKey,
          brand: this.config.brand,
          sdk_version: SDK_VERSION
        })
      });
      const latencyMs = Date.now() - startTime;
      const text = await response.text();
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch (e8) {
        return {
          connected: false,
          status: "FAILED",
          brand: this.config.brand,
          app_id: this.config.appId,
          database_connected: false,
          key_valid: false,
          latency_ms: latencyMs,
          gateway_url: endpoint,
          error: `Gateway returned non-JSON response (HTTP ${response.status})`,
          error_code: "INVALID_GATEWAY_RESPONSE"
        };
      }
      if (!response.ok || parsed.connected === false || parsed.key_valid === false) {
        return {
          connected: false,
          status: "FAILED",
          brand: parsed.brand || this.config.brand,
          app_id: String(parsed.app_id || this.config.appId),
          review_status: typeof parsed.review_status === "string" ? parsed.review_status : void 0,
          database_connected: false,
          key_valid: false,
          latency_ms: latencyMs,
          gateway_url: endpoint,
          error: String(parsed.error || `HTTP ${response.status}: Server verification rejected`),
          error_code: typeof parsed.error_code === "string" ? parsed.error_code : void 0
        };
      }
      return {
        connected: Boolean(_nullishCoalesce(parsed.connected, () => ( true))),
        status: String(parsed.status || "OPERATIONAL"),
        brand: parsed.brand || this.config.brand,
        app_id: String(parsed.app_id || this.config.appId),
        app_name: parsed.app_name ? String(parsed.app_name) : void 0,
        connection_tier: parsed.connection_tier ? String(parsed.connection_tier) : void 0,
        review_status: parsed.review_status ? String(parsed.review_status) : void 0,
        database_connected: Boolean(_nullishCoalesce(parsed.database_connected, () => ( true))),
        key_valid: Boolean(_nullishCoalesce(parsed.key_valid, () => ( true))),
        key_brand: parsed.key_brand,
        key_prefix: typeof parsed.key_prefix === "string" ? parsed.key_prefix : void 0,
        enclave_status: typeof parsed.enclave_status === "string" ? parsed.enclave_status : "ONLINE",
        requested_scopes: Array.isArray(parsed.requested_scopes) ? parsed.requested_scopes : void 0,
        server_timestamp: typeof parsed.server_timestamp === "string" ? parsed.server_timestamp : (/* @__PURE__ */ new Date()).toISOString(),
        latency_ms: latencyMs,
        gateway_url: endpoint
      };
    } catch (err) {
      return {
        connected: false,
        status: "FAILED",
        brand: this.config.brand,
        app_id: this.config.appId,
        database_connected: false,
        key_valid: false,
        latency_ms: Date.now() - startTime,
        gateway_url: endpoint,
        error: err instanceof Error ? err.message : "Network error verifying connection",
        error_code: "NETWORK_ERROR"
      };
    }
  }
  /**
   * Express / Connect middleware for protecting backend endpoints
   */
  middleware(requiredScopes) {
    return async (req, res, next) => {
      try {
        const authHeader = _optionalChain([req, 'optionalAccess', _ => _.headers, 'optionalAccess', _2 => _2.authorization]);
        if (typeof authHeader !== "string" || !authHeader.startsWith("Bearer ")) {
          return res.status(401).json({ error: "Missing or malformed Authorization header with Bearer token" });
        }
        const token = authHeader.substring(7).trim();
        const verification = await this.verifyConsentToken(token);
        if (!verification.valid) {
          return res.status(401).json({
            error: verification.error || "Invalid RMASIN token",
            error_code: verification.error_code
          });
        }
        if (requiredScopes && requiredScopes.length > 0) {
          const granted = verification.scopes || [];
          const hasAllScopes = requiredScopes.every((scope) => granted.includes(scope));
          if (!hasAllScopes) {
            return res.status(403).json({
              error: "Forbidden: Insufficient RMASIN token scopes",
              required: requiredScopes,
              granted
            });
          }
        }
        req.rmasinUser = {
          identity_id: verification.identity_id,
          app_id: verification.app_id || this.config.appId,
          brand: verification.brand || this.config.brand,
          scopes: verification.scopes || [],
          profile: verification.profile,
          public_profile: verification.public_profile,
          citizen_profile: verification.citizen_profile,
          entity_profile: verification.entity_profile,
          expires_at: verification.expires_at,
          latency_ms: verification.latency_ms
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
  async getPublicProfile(identifier) {
    const clean = String(identifier || "").trim();
    if (!clean) return null;
    try {
      const response = await _chunkUCALJZEKcjs.fetchWithTimeout.call(void 0, this.config.apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-rmiasin-app-id": this.config.appId,
          "x-rmiasin-sdk-version": SDK_VERSION
        },
        body: JSON.stringify({
          action: "public_profile",
          identifier: clean,
          app_id: this.config.appId,
          sdk_version: SDK_VERSION
        })
      });
      if (!response.ok) return null;
      const data = await response.json();
      if (!data || data.found !== true) return null;
      return data;
    } catch (e9) {
      return null;
    }
  }
  /**
   * Searches the Sovereign Public Directory across all 6 entity classes.
   */
  async searchPublicProfiles(query = "", options) {
    const empty = {
      query,
      identity_class: _nullishCoalesce(_optionalChain([options, 'optionalAccess', _3 => _3.identityClass]), () => ( null)),
      count: 0,
      results: []
    };
    try {
      const response = await _chunkUCALJZEKcjs.fetchWithTimeout.call(void 0, this.config.apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-rmiasin-app-id": this.config.appId,
          "x-rmiasin-sdk-version": SDK_VERSION
        },
        body: JSON.stringify({
          action: "public_search",
          query,
          identity_class: _nullishCoalesce(_optionalChain([options, 'optionalAccess', _4 => _4.identityClass]), () => ( null)),
          limit: _nullishCoalesce(_optionalChain([options, 'optionalAccess', _5 => _5.limit]), () => ( 24)),
          app_id: this.config.appId,
          sdk_version: SDK_VERSION
        })
      });
      if (!response.ok) return empty;
      const data = await response.json();
      const results = Array.isArray(_optionalChain([data, 'optionalAccess', _6 => _6.results])) ? data.results : [];
      return {
        query: String(_nullishCoalesce(_optionalChain([data, 'optionalAccess', _7 => _7.query]), () => ( query))),
        identity_class: typeof _optionalChain([data, 'optionalAccess', _8 => _8.identity_class]) === "string" ? data.identity_class : _nullishCoalesce(_optionalChain([options, 'optionalAccess', _9 => _9.identityClass]), () => ( null)),
        count: Number(_nullishCoalesce(_optionalChain([data, 'optionalAccess', _10 => _10.count]), () => ( results.length))),
        results
      };
    } catch (e10) {
      return empty;
    }
  }
}, _class);


















exports.DATABASE_SCHEMAS = _chunkUCALJZEKcjs.DATABASE_SCHEMAS; exports.DEFAULT_API_URL = DEFAULT_API_URL; exports.DEFAULT_PORTAL_URL = DEFAULT_PORTAL_URL; exports.INTEGRATION_GUIDE = _chunkUCALJZEKcjs.INTEGRATION_GUIDE; exports.RmasinServer = RmasinServer; exports.SDK_VERSION = SDK_VERSION; exports.SOVEREIGN_CONSENT_SCOPES = _chunkUCALJZEKcjs.SOVEREIGN_CONSENT_SCOPES; exports.SOVEREIGN_GATEWAYS = _chunkUCALJZEKcjs.SOVEREIGN_GATEWAYS; exports.detectAppIdBrand = _chunkUCALJZEKcjs.detectAppIdBrand; exports.detectAppIdBrandOrNull = _chunkUCALJZEKcjs.detectAppIdBrandOrNull; exports.detectKeyBrand = _chunkUCALJZEKcjs.detectKeyBrand; exports.detectKeyBrandOrNull = _chunkUCALJZEKcjs.detectKeyBrandOrNull; exports.normalizeEpochMs = _chunkUCALJZEKcjs.normalizeEpochMs; exports.prepareForAppDatabase = _chunkUCALJZEKcjs.prepareForAppDatabase; exports.resolveSessionExpiresAtMs = _chunkUCALJZEKcjs.resolveSessionExpiresAtMs; exports.validateApiKeyFormat = _chunkUCALJZEKcjs.validateApiKeyFormat; exports.validateRsidFormat = _chunkUCALJZEKcjs.validateRsidFormat;
//# sourceMappingURL=node.cjs.map