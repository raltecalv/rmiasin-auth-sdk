"use strict";Object.defineProperty(exports, "__esModule", {value: true}); function _nullishCoalesce(lhs, rhsFn) { if (lhs != null) { return lhs; } else { return rhsFn(); } } function _optionalChain(ops) { let lastAccessLHS = undefined; let value = ops[0]; let i = 1; while (i < ops.length) { const op = ops[i]; const fn = ops[i + 1]; i += 2; if ((op === 'optionalAccess' || op === 'optionalCall') && value == null) { return undefined; } if (op === 'access' || op === 'optionalAccess') { lastAccessLHS = value; value = fn(value); } else if (op === 'call' || op === 'optionalCall') { value = fn((...args) => value.call(lastAccessLHS, ...args)); lastAccessLHS = undefined; } } return value; }// src/index.ts
var SDK_VERSION = "5.1.0";
var PROTOCOL_VERSION = "5.1.0";
var OFFICIAL_PORTAL_URL = "https://rmiasin.raltecalv.com";
var SESSION_CHANGED_EVENT = "rmiasin:session-changed";
var UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function isUuidString(value) {
  return typeof value === "string" && UUID_REGEX.test(value.trim());
}
function buildRegisteredAppsPublicRestFilter(appId) {
  const clean = appId.trim();
  const encoded = encodeURIComponent(clean);
  if (isUuidString(clean)) {
    return `or=(id.eq.${encoded},app_id.eq.${encoded},client_id.eq.${encoded})`;
  }
  return `or=(app_id.eq.${encoded},client_id.eq.${encoded})`;
}
var SOVEREIGN_GATEWAYS = {
  RALTECALV: {
    brand: "RALTECALV",
    name: "Ralt\xE9calv Sovereign Enclave Suite",
    apiUrl: "https://axabpwxfvqsjpyvevaeg.supabase.co/functions/v1/extension-api?brand=RALTECALV",
    portalUrl: "https://rmiasin.raltecalv.com",
    keyPrefix: "raltecalv_live_",
    testKeyPrefix: "raltecalv_test_",
    appIdPrefix: "RALTECALV_APP_",
    description: "Primary institutional foundation gateway for sovereign institutional, enterprise, and asset applications."
  },
  RMIASIN: {
    brand: "RMIASIN",
    name: "RMIASIN Sovereign Civil Registry",
    apiUrl: "https://axabpwxfvqsjpyvevaeg.supabase.co/functions/v1/extension-api?brand=RMIASIN",
    portalUrl: "https://rmiasin.raltecalv.com",
    keyPrefix: "rmiasin_live_",
    testKeyPrefix: "rmiasin_test_",
    appIdPrefix: "RMIASIN_APP_",
    description: "Sovereign civil identity registry gateway for individual citizens, identity verification, and public verifiers."
  },
  CELESTIAL: {
    brand: "CELESTIAL",
    name: "Celestial Sovereign Allied & Interoperability Gateway",
    apiUrl: "https://axabpwxfvqsjpyvevaeg.supabase.co/functions/v1/extension-api?brand=CELESTIAL",
    portalUrl: "https://rmiasin.raltecalv.com",
    keyPrefix: "celestial_live_",
    testKeyPrefix: "celestial_test_",
    appIdPrefix: "CELESTIAL_APP_",
    description: "Cross-realm interoperability and allied external system authentication gateway."
  }
};
function detectKeyBrandOrNull(apiKey) {
  if (!apiKey || typeof apiKey !== "string") return null;
  const clean = apiKey.trim().toLowerCase();
  if (clean.startsWith("raltecalv_")) return "RALTECALV";
  if (clean.startsWith("rmiasin_")) return "RMIASIN";
  if (clean.startsWith("celestial_")) return "CELESTIAL";
  return null;
}
function detectKeyBrand(apiKey) {
  return _nullishCoalesce(detectKeyBrandOrNull(apiKey), () => ( "RALTECALV"));
}
function detectAppIdBrandOrNull(appId) {
  if (!appId || typeof appId !== "string") return null;
  const clean = appId.trim().toUpperCase();
  if (clean.startsWith("RMIASIN_APP_") || clean.startsWith("RMIASIN-APP-") || clean.startsWith("RMIASIN")) {
    return "RMIASIN";
  }
  if (clean.startsWith("CELESTIAL_APP_") || clean.startsWith("CELESTIAL-APP-") || clean.startsWith("CELESTIAL")) {
    return "CELESTIAL";
  }
  if (clean.startsWith("RALTECALV_APP_") || clean.startsWith("RALTECALV-APP-") || clean.startsWith("RALTECALV")) {
    return "RALTECALV";
  }
  return null;
}
function detectAppIdBrand(appId) {
  return _nullishCoalesce(detectAppIdBrandOrNull(appId), () => ( "RALTECALV"));
}
function validateApiKeyFormat(apiKey, expectedBrand) {
  if (!apiKey || typeof apiKey !== "string") {
    return {
      valid: false,
      brand: "RALTECALV",
      keyType: "RALTECALV_LIVE",
      prefix: "",
      error: "API key string is required"
    };
  }
  const clean = apiKey.trim();
  let brand = "RALTECALV";
  let keyType = "RALTECALV_LIVE";
  let prefix = "";
  if (clean.startsWith("raltecalv_live_")) {
    brand = "RALTECALV";
    keyType = "RALTECALV_LIVE";
    prefix = "raltecalv_live_";
  } else if (clean.startsWith("raltecalv_test_")) {
    brand = "RALTECALV";
    keyType = "RALTECALV_TEST";
    prefix = "raltecalv_test_";
  } else if (clean.startsWith("rmiasin_live_")) {
    brand = "RMIASIN";
    keyType = "RMIASIN_LIVE";
    prefix = "rmiasin_live_";
  } else if (clean.startsWith("rmiasin_test_")) {
    brand = "RMIASIN";
    keyType = "RMIASIN_TEST";
    prefix = "rmiasin_test_";
  } else if (clean.startsWith("celestial_live_")) {
    brand = "CELESTIAL";
    keyType = "CELESTIAL_LIVE";
    prefix = "celestial_live_";
  } else if (clean.startsWith("celestial_test_")) {
    brand = "CELESTIAL";
    keyType = "CELESTIAL_TEST";
    prefix = "celestial_test_";
  } else {
    return {
      valid: false,
      brand: "RALTECALV",
      keyType: "RALTECALV_LIVE",
      prefix: "",
      error: `Unrecognized API key prefix. Must begin with raltecalv_live_, rmiasin_live_, or celestial_live_.`
    };
  }
  if (clean.length < 32) {
    return {
      valid: false,
      brand,
      keyType,
      prefix,
      error: "API key is too short. Expected at least 32 characters of cryptographic entropy."
    };
  }
  if (expectedBrand && brand !== expectedBrand) {
    return {
      valid: false,
      brand,
      keyType,
      prefix,
      error: `Key brand mismatch: presented ${brand} key but expected ${expectedBrand}.`
    };
  }
  return { valid: true, brand, keyType, prefix };
}
var SOVEREIGN_CONSENT_SCOPES = [
  { code: "identity.rsid_only", description: "Read public sovereign RSID only", category: "core" },
  { code: "identity.class_only", description: "Read entity identity class designation", category: "core" },
  { code: "trust_tier.read", description: "Read cryptographic verification trust tier", category: "core" },
  { code: "entity.status", description: "Read active lifecycle status and entity classification", category: "core" },
  { code: "lifecycle.status_read", description: "Read current lifecycle status", category: "core" },
  { code: "biometric.status_read", description: "Read biometric verification status", category: "core" },
  { code: "profile.identity.read", description: "Read authenticated identity profile information", category: "profile" },
  { code: "contact.email_only", description: "Read sovereign email routing endpoint", category: "core" },
  { code: "geography.country_only", description: "Read sovereign jurisdiction of operation", category: "core" },
  { code: "profile.origin.read", description: "Read origin entity metadata and genesis timestamp", category: "profile" },
  { code: "profile.preferences.read", description: "Read preferences and regional locale settings", category: "profile" },
  { code: "profile.contacts.read", description: "Read verified communication channels", category: "profile" },
  { code: "profile.affiliations.read", description: "Read verified institutional memberships", category: "profile" },
  { code: "profile.pearlmind.read", description: "Read PearlMind handle, created characters, and multiverse dossier", category: "auxiliary" },
  { code: "profile.security.read", description: "Read cryptographic public key fingerprint and security posture", category: "auxiliary" },
  { code: "citizen_profile.read", description: "Read Citizen Profile public and consented attributes", category: "auxiliary" },
  { code: "rchain.address.derive", description: "Derive deterministic RChain wallet address bindings", category: "auxiliary" },
  { code: "telemetry.events.write", description: "Write signed verification telemetry events", category: "auxiliary" },
  { code: "enclave.proof.verify", description: "Verify zero-knowledge enclave and PKCE proofs", category: "auxiliary" },
  { code: "interop.federation_session", description: "Access cross-system federation interoperability claims", category: "auxiliary" }
];
var DEFAULT_PORTAL_URL = "https://rmiasin.raltecalv.com";
var DEFAULT_API_URL = "https://axabpwxfvqsjpyvevaeg.supabase.co/functions/v1/extension-api";
var DEFAULT_FETCH_TIMEOUT_MS = 1e4;
var SHA256_K = new Uint32Array([
  1116352408,
  1899447441,
  3049323471,
  3921009573,
  961987163,
  1508970993,
  2453635748,
  2870763221,
  3624381080,
  310598401,
  607225278,
  1426881987,
  1925078388,
  2162078206,
  2614888103,
  3248222580,
  3835390401,
  4022224774,
  264347078,
  604807628,
  770255983,
  1249150122,
  1555081692,
  1996064986,
  2554220882,
  2821834349,
  2952996808,
  3210313671,
  3336571891,
  3584528711,
  113926993,
  338241895,
  666307205,
  773529912,
  1294757372,
  1396182291,
  1695183700,
  1986661051,
  2177026350,
  2456956037,
  2730485921,
  2820302411,
  3259730800,
  3345764771,
  3516065817,
  3600352804,
  4094571909,
  275423344,
  430227734,
  506948616,
  659060556,
  883997877,
  958139571,
  1322822218,
  1537002063,
  1747873779,
  1955562222,
  2024104815,
  2227730452,
  2361852424,
  2428436474,
  2756734187,
  3204031479,
  3329325298
]);
function sha256BytesSync(data) {
  const bitLen = data.length * 8;
  const paddedLen = Math.ceil((data.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(data);
  padded[data.length] = 128;
  const view = new DataView(padded.buffer);
  const highBits = Math.floor(bitLen / 4294967296);
  const lowBits = bitLen >>> 0;
  view.setUint32(paddedLen - 8, highBits, false);
  view.setUint32(paddedLen - 4, lowBits, false);
  let h0 = 1779033703;
  let h1 = 3144134277;
  let h2 = 1013904242;
  let h3 = 2773480762;
  let h4 = 1359893119;
  let h5 = 2600822924;
  let h6 = 528734635;
  let h7 = 1541459225;
  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = (w[i - 15] >>> 7 | w[i - 15] << 25) ^ (w[i - 15] >>> 18 | w[i - 15] << 14) ^ w[i - 15] >>> 3;
      const s1 = (w[i - 2] >>> 17 | w[i - 2] << 15) ^ (w[i - 2] >>> 19 | w[i - 2] << 13) ^ w[i - 2] >>> 10;
      w[i] = w[i - 16] + s0 + w[i - 7] + s1 >>> 0;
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
      const S1 = (e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7);
      const ch = e & f ^ ~e & g;
      const temp1 = h + S1 + ch + SHA256_K[i] + w[i] >>> 0;
      const S0 = (a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10);
      const maj = a & b ^ a & c ^ b & c;
      const temp2 = S0 + maj >>> 0;
      h = g;
      g = f;
      f = e;
      e = d + temp1 >>> 0;
      d = c;
      c = b;
      b = a;
      a = temp1 + temp2 >>> 0;
    }
    h0 = h0 + a >>> 0;
    h1 = h1 + b >>> 0;
    h2 = h2 + c >>> 0;
    h3 = h3 + d >>> 0;
    h4 = h4 + e >>> 0;
    h5 = h5 + f >>> 0;
    h6 = h6 + g >>> 0;
    h7 = h7 + h >>> 0;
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
function sha256HexSync(input) {
  const bytes = new TextEncoder().encode(input);
  const digest = sha256BytesSync(bytes);
  return Array.from(digest, (b) => b.toString(16).padStart(2, "0")).join("");
}
function toBase64Url(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  if (typeof btoa === "function") {
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  const Buf = globalThis.Buffer;
  if (Buf) {
    return Buf.from(bytes).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  throw new Error("[RMASIN SDK] No Base64 encoder available in this runtime.");
}
function getRandomBytes(length) {
  const array = new Uint8Array(length);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(array);
    return array;
  }
  throw new Error("[RMASIN SDK] Cryptographically secure random generator (crypto.getRandomValues) is unavailable.");
}
async function fetchWithTimeout(url, init = {}, timeoutMs = DEFAULT_FETCH_TIMEOUT_MS) {
  if (init.signal) {
    return fetch(url, init);
  }
  if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") {
    return fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  }
  if (typeof AbortController !== "undefined") {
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
function normalizeEpochMs(raw) {
  if (typeof raw === "number" && Number.isFinite(raw) && raw >= 0) {
    return raw < 1e12 ? raw * 1e3 : raw;
  }
  if (typeof raw === "string" && raw.trim()) {
    const asNum = Number(raw);
    if (Number.isFinite(asNum) && asNum >= 0) {
      return asNum < 1e12 ? asNum * 1e3 : asNum;
    }
    const parsed = Date.parse(raw);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      return parsed;
    }
  }
  return null;
}
function resolveSessionExpiresAtMs(session) {
  if (!session || typeof session !== "object") return null;
  const directExpires = normalizeEpochMs(_optionalChain([session, 'access', _ => _.identity, 'optionalAccess', _2 => _2.expires_at]));
  if (directExpires !== null) {
    return directExpires;
  }
  if (typeof session.expires_in === "number" && Number.isFinite(session.expires_in)) {
    const issuedAt = _nullishCoalesce(normalizeEpochMs(_optionalChain([session, 'access', _3 => _3.identity, 'optionalAccess', _4 => _4.issued_at])), () => ( Date.now()));
    return issuedAt + session.expires_in * 1e3;
  }
  return null;
}
function prepareForAppDatabase(auth) {
  const issuedMs = _nullishCoalesce(normalizeEpochMs(_optionalChain([auth, 'access', _5 => _5.identity, 'optionalAccess', _6 => _6.issued_at])), () => ( Date.now()));
  const fallbackExpiresIn = typeof auth.expires_in === "number" && Number.isFinite(auth.expires_in) ? auth.expires_in : 2592e3;
  const expiresMs = _nullishCoalesce(resolveSessionExpiresAtMs(auth), () => ( issuedMs + fallbackExpiresIn * 1e3));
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
    brand: auth.brand || auth.identity.brand || "RALTECALV",
    app_id: auth.app_id || auth.identity.app_id,
    granted_scopes: auth.scopes,
    contact_email: _nullishCoalesce(auth.identity.contact_email, () => ( null)),
    nation_of_operation: auth.identity.nation_of_operation,
    username: _nullishCoalesce(_nullishCoalesce(auth.identity.username, () => ( auth.identity.reserved_handle)), () => ( null)),
    nickname: _nullishCoalesce(_nullishCoalesce(auth.identity.nickname, () => ( auth.identity.display_name)), () => ( null)),
    display_name: _nullishCoalesce(auth.identity.display_name, () => ( null)),
    bio: _nullishCoalesce(auth.identity.bio, () => ( null)),
    description: _nullishCoalesce(auth.identity.description, () => ( null)),
    public_profile: auth.identity.public_profile,
    citizen_profile: auth.identity.citizen_profile,
    entity_profile: auth.identity.entity_profile,
    authenticated_at: new Date(issuedMs).toISOString(),
    expires_at: new Date(expiresMs).toISOString()
  };
}
var memoryLocalStorage = /* @__PURE__ */ new Map();
var memorySessionStorage = /* @__PURE__ */ new Map();
function safeLocalGet(key) {
  try {
    if (typeof localStorage !== "undefined") {
      return localStorage.getItem(key);
    }
  } catch (e2) {
  }
  return _nullishCoalesce(memoryLocalStorage.get(key), () => ( null));
}
function safeLocalSet(key, value) {
  memoryLocalStorage.set(key, value);
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(key, value);
    }
  } catch (e3) {
  }
}
function safeLocalRemove(key) {
  memoryLocalStorage.delete(key);
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem(key);
    }
  } catch (e4) {
  }
}
function safeSessionGet(key) {
  try {
    if (typeof sessionStorage !== "undefined") {
      const val = sessionStorage.getItem(key);
      if (val !== null) return val;
    }
  } catch (e5) {
  }
  return _nullishCoalesce(memorySessionStorage.get(key), () => ( null));
}
function safeSessionSet(key, value) {
  memorySessionStorage.set(key, value);
  try {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.setItem(key, value);
    }
  } catch (e6) {
  }
}
function safeSessionRemove(key) {
  memorySessionStorage.delete(key);
  try {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.removeItem(key);
    }
  } catch (e7) {
  }
}
var redirectCallbackCache = /* @__PURE__ */ new Map();
function clearRedirectCallbackCacheForPrefix(storagePrefix) {
  const prefix = `${storagePrefix}::`;
  for (const key of Array.from(redirectCallbackCache.keys())) {
    if (key.startsWith(prefix)) {
      redirectCallbackCache.delete(key);
    }
  }
}
var RmasinClient = class {
  
  constructor(config) {
    if (!config.appId) {
      throw new Error("[RMASIN SDK] appId is required. Obtain one at the RMIASIN Extension Portal.");
    }
    const defaultBrand = config.brand ? config.brand : detectAppIdBrand(config.appId);
    const gateway = SOVEREIGN_GATEWAYS[defaultBrand] || SOVEREIGN_GATEWAYS.RALTECALV;
    this.config = {
      appId: config.appId,
      brand: defaultBrand,
      portalUrl: (config.portalUrl || gateway.portalUrl).replace(/\/+$/, ""),
      apiUrl: (config.apiUrl || gateway.apiUrl).replace(/\/+$/, ""),
      redirectUri: config.redirectUri || (typeof window !== "undefined" ? window.location.origin : ""),
      scopes: config.scopes || ["identity.rsid_only", "trust_tier.read"],
      storagePrefix: config.storagePrefix || `rmiasin_auth_${config.appId}`
    };
  }
  getBrandGateway() {
    return SOVEREIGN_GATEWAYS[this.config.brand] || SOVEREIGN_GATEWAYS.RALTECALV;
  }
  getBrand() {
    return this.config.brand;
  }
  getAppId() {
    return this.config.appId;
  }
  getStoragePrefix() {
    return this.config.storagePrefix;
  }
  /**
   * Generates a cryptographic PKCE verifier and RFC 7636 S256 challenge synchronously.
   */
  generatePkcePair() {
    const verifier = toBase64Url(getRandomBytes(32));
    const challengeBytes = sha256BytesSync(new TextEncoder().encode(verifier));
    const challenge = toBase64Url(challengeBytes);
    return { verifier, challenge };
  }
  /**
   * Asynchronous PKCE pair generator using Web Crypto crypto.subtle.digest('SHA-256').
   */
  async generatePkcePairAsync() {
    const verifier = toBase64Url(getRandomBytes(32));
    if (typeof crypto !== "undefined" && crypto.subtle && typeof crypto.subtle.digest === "function") {
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
      return { verifier, challenge: toBase64Url(new Uint8Array(digest)) };
    }
    const challengeBytes = sha256BytesSync(new TextEncoder().encode(verifier));
    return { verifier, challenge: toBase64Url(challengeBytes) };
  }
  /**
   * Generates cryptographically random OAuth state using Web Crypto.
   */
  generateState() {
    return toBase64Url(getRandomBytes(24));
  }
  /**
   * Constructs the Sovereign Authentication URL for RMASIN with S256 PKCE challenge.
   */
  getAuthUrl(options) {
    const { verifier, challenge } = this.generatePkcePair();
    const state = _optionalChain([options, 'optionalAccess', _7 => _7.state]) || this.generateState();
    const scopes = (_optionalChain([options, 'optionalAccess', _8 => _8.scopes]) || this.config.scopes).join(" ");
    const redirectUri = _optionalChain([options, 'optionalAccess', _9 => _9.redirectUri]) || this.config.redirectUri;
    const brand = _optionalChain([options, 'optionalAccess', _10 => _10.brand]) || this.config.brand;
    const params = new URLSearchParams({
      client_id: this.config.appId,
      app_id: this.config.appId,
      brand,
      response_type: "code",
      scope: scopes,
      redirect_uri: redirectUri,
      state,
      code_challenge: challenge,
      code_challenge_method: "S256",
      source: "rmiasin_sdk",
      sdk_version: SDK_VERSION
    });
    if (_optionalChain([options, 'optionalAccess', _11 => _11.prompt])) {
      params.set("prompt", options.prompt);
    }
    const url = `${this.config.portalUrl}/consent?${params.toString()}`;
    return { url, state, verifier, challenge };
  }
  /**
   * Async variant using Web Crypto subtle.digest for PKCE challenge derivation.
   */
  async getAuthUrlAsync(options) {
    const { verifier, challenge } = await this.generatePkcePairAsync();
    const state = _optionalChain([options, 'optionalAccess', _12 => _12.state]) || this.generateState();
    const scopes = (_optionalChain([options, 'optionalAccess', _13 => _13.scopes]) || this.config.scopes).join(" ");
    const redirectUri = _optionalChain([options, 'optionalAccess', _14 => _14.redirectUri]) || this.config.redirectUri;
    const brand = _optionalChain([options, 'optionalAccess', _15 => _15.brand]) || this.config.brand;
    const params = new URLSearchParams({
      client_id: this.config.appId,
      app_id: this.config.appId,
      brand,
      response_type: "code",
      scope: scopes,
      redirect_uri: redirectUri,
      state,
      code_challenge: challenge,
      code_challenge_method: "S256",
      source: "rmiasin_sdk",
      sdk_version: SDK_VERSION
    });
    if (_optionalChain([options, 'optionalAccess', _16 => _16.prompt])) {
      params.set("prompt", options.prompt);
    }
    const url = `${this.config.portalUrl}/consent?${params.toString()}`;
    return { url, state, verifier, challenge };
  }
  /**
   * Registers the S256 PKCE challenge with the enclave gateway so server-side code exchange can verify it.
   */
  async registerPkceChallenge(state, challenge, redirectUri) {
    if (!state || !challenge) return false;
    try {
      const response = await fetchWithTimeout(this.config.apiUrl, {
        method: "POST",
        keepalive: true,
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          action: "register_pkce",
          app_id: this.config.appId,
          state,
          code_challenge: challenge,
          redirect_uri: redirectUri || this.config.redirectUri,
          sdk_version: SDK_VERSION
        })
      });
      return response.ok;
    } catch (e8) {
      return false;
    }
  }
  /**
   * Initiate "Log In with RMASIN" via a secure browser popup window.
   * Enforces strict portal origin checks, mandatory OAuth state equality,
   * complete listener cleanup, and configurable timeout protection.
   */
  async loginWithPopup(options) {
    if (typeof window === "undefined") {
      throw new Error("[RMASIN SDK] loginWithPopup can only be executed in a browser environment.");
    }
    const startTime = Date.now();
    const { url, state } = this.getAuthUrl({ ...options, popup: true });
    const expectedPortalOrigin = new URL(this.config.portalUrl).origin;
    const width = _optionalChain([options, 'optionalAccess', _17 => _17.popupWidth]) || 540;
    const height = _optionalChain([options, 'optionalAccess', _18 => _18.popupHeight]) || 680;
    const left = window.screenX + (window.outerWidth - width) / 2;
    const top = window.screenY + (window.outerHeight - height) / 2;
    const timeoutMs = typeof _optionalChain([options, 'optionalAccess', _19 => _19.timeoutMs]) === "number" && options.timeoutMs > 0 ? options.timeoutMs : 3e5;
    const popupWindow = window.open(
      url,
      "rmiasin_login_window",
      `width=${width},height=${height},left=${left},top=${top},status=no,toolbar=no,menubar=no`
    );
    if (!popupWindow) {
      throw new Error("[RMASIN SDK] Popup was blocked by browser. Please allow popups for this domain.");
    }
    return new Promise((resolve, reject) => {
      let settled = false;
      const cleanup = () => {
        window.removeEventListener("message", handleMessage);
        clearInterval(pollTimer);
        clearTimeout(timeoutTimer);
      };
      const closePopupSafely = () => {
        try {
          if (!popupWindow.closed) popupWindow.close();
        } catch (e9) {
        }
      };
      const handleMessage = async (event) => {
        if (event.origin !== expectedPortalOrigin) return;
        if (!event.data || typeof event.data !== "object") return;
        const data = event.data;
        if (data.type === "RMASIN_AUTH_SUCCESS") {
          if (!data.state || data.state !== state) {
            if (settled) return;
            settled = true;
            cleanup();
            closePopupSafely();
            reject(new Error("[RMASIN SDK] State mismatch error. Potential CSRF."));
            return;
          }
          if (settled) return;
          settled = true;
          cleanup();
          closePopupSafely();
          const rawPayload = data.payload;
          if (!rawPayload || !rawPayload.consent_token_id && !rawPayload.token) {
            reject(new Error("[RMASIN SDK] Consent payload did not include a valid consent token."));
            return;
          }
          const normalized = this.normalizeAuthResponse(rawPayload);
          this.saveSession(normalized);
          const latency = Date.now() - startTime;
          await this.recordEvent({
            event: "CONSENT_GRANTED",
            status: "SUCCESS",
            rsid: _optionalChain([normalized, 'access', _20 => _20.identity, 'optionalAccess', _21 => _21.rsid_display]),
            latency_ms: latency,
            metadata: {
              brand: this.config.brand,
              mode: "popup",
              scopes: normalized.scopes
            }
          }).catch(() => {
          });
          resolve(normalized);
        } else if (data.type === "RMASIN_AUTH_ERROR") {
          if (data.state && data.state !== state) {
            return;
          }
          if (settled) return;
          settled = true;
          cleanup();
          closePopupSafely();
          const errMessage = typeof data.error === "string" && data.error ? data.error : "Authentication rejected by user";
          const latency = Date.now() - startTime;
          await this.recordEvent({
            event: "FAILED_VALIDATION",
            status: "FAILED",
            latency_ms: latency,
            metadata: { error: errMessage }
          }).catch(() => {
          });
          reject(new Error(errMessage));
        }
      };
      window.addEventListener("message", handleMessage);
      const pollTimer = setInterval(() => {
        if (popupWindow.closed && !settled) {
          settled = true;
          cleanup();
          reject(new Error("[RMASIN SDK] Authentication popup was closed by user."));
        }
      }, 500);
      const timeoutTimer = setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        closePopupSafely();
        reject(new Error(`[RMASIN SDK] Authentication timed out after ${Math.round(timeoutMs / 1e3)}s.`));
      }, timeoutMs);
    });
  }
  /**
   * Redirect user to RMASIN Sovereign Consent Portal
   */
  loginWithRedirect(options) {
    if (typeof window === "undefined") return;
    clearRedirectCallbackCacheForPrefix(this.config.storagePrefix);
    const { url, state, verifier, challenge } = this.getAuthUrl(options);
    const redirectUri = _optionalChain([options, 'optionalAccess', _22 => _22.redirectUri]) || this.config.redirectUri;
    safeSessionSet(`${this.config.storagePrefix}_state`, state);
    safeSessionSet(`${this.config.storagePrefix}_verifier`, verifier);
    safeSessionSet(`${this.config.storagePrefix}_redirect_uri`, redirectUri);
    void this.registerPkceChallenge(state, challenge, redirectUri);
    window.location.href = url;
  }
  /**
   * Synchronously inspects URL query parameters from an OAuth redirect without mutating storage.
   */
  parseRedirectParams() {
    if (typeof window === "undefined") {
      return {
        code: null,
        token: null,
        consent_token_id: null,
        state: null,
        error: null,
        rsid: null,
        scopes: [],
        app_id: null,
        brand: null
      };
    }
    const params = new URLSearchParams(window.location.search);
    const scopeRaw = params.get("scopes") || params.get("scope") || "";
    return {
      code: params.get("code"),
      token: params.get("token"),
      consent_token_id: params.get("consent_token_id"),
      state: params.get("state"),
      error: params.get("error_description") || params.get("error"),
      rsid: params.get("rsid"),
      scopes: scopeRaw ? scopeRaw.split(/[\s,+]+/).filter(Boolean) : [],
      app_id: params.get("app_id"),
      brand: params.get("brand")
    };
  }
  /**
   * Exchanges a redirect authorization code (and PKCE verifier) for an active RmasinAuthResponse
   * via the Sovereign Extension API, then persists the session.
   */
  async exchangeCodeForSession(code, codeVerifier, state) {
    if (!code || typeof code !== "string") {
      throw new Error("[RMASIN SDK] Authorization code is required for exchange.");
    }
    const redirectUri = safeSessionGet(`${this.config.storagePrefix}_redirect_uri`) || this.config.redirectUri;
    const response = await fetchWithTimeout(this.config.apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        action: "exchange_code",
        app_id: this.config.appId,
        brand: this.config.brand,
        code,
        consent_token_id: code,
        code_verifier: codeVerifier,
        state,
        redirect_uri: redirectUri,
        sdk_version: SDK_VERSION
      })
    });
    const text = await response.text();
    let parsed = {};
    try {
      parsed = JSON.parse(text);
    } catch (e10) {
      throw new Error(`[RMASIN SDK] Invalid JSON response from authorization code exchange (${response.status}).`);
    }
    if (!response.ok || parsed.valid === false || typeof parsed.error === "string") {
      throw new Error(String(parsed.error || `Authorization code exchange failed (${response.status}).`));
    }
    const authPayload = this.normalizeAuthResponse(parsed);
    this.saveSession(authPayload);
    return authPayload;
  }
  /**
   * Validates redirect OAuth state strictly (clearing one-time sessionStorage state & verifier),
   * checks error params, exchanges the authorization code for a session, cleans sensitive query
   * params from the browser URL, and returns the authenticated RmasinAuthResponse (or null if no callback).
   */
  async handleRedirectCallback() {
    if (typeof window === "undefined") return null;
    const search = window.location.search || "";
    const parsed = this.parseRedirectParams();
    if (!parsed.code && !parsed.token && !parsed.consent_token_id && !parsed.error) {
      return null;
    }
    const cacheKey = `${this.config.storagePrefix}::${search}`;
    const storedPendingState = safeSessionGet(`${this.config.storagePrefix}_state`);
    const existing = redirectCallbackCache.get(cacheKey);
    if (existing) {
      if (!parsed.state || storedPendingState !== parsed.state) {
        return existing;
      }
      redirectCallbackCache.delete(cacheKey);
    }
    const executeCallback = async () => {
      const expectedState = safeSessionGet(`${this.config.storagePrefix}_state`);
      const savedVerifier = safeSessionGet(`${this.config.storagePrefix}_verifier`);
      safeSessionRemove(`${this.config.storagePrefix}_state`);
      safeSessionRemove(`${this.config.storagePrefix}_verifier`);
      safeSessionRemove(`${this.config.storagePrefix}_redirect_uri`);
      if (!parsed.state || !expectedState || parsed.state !== expectedState) {
        throw new Error("[RMASIN SDK] OAuth state mismatch or expired callback state. Potential CSRF.");
      }
      if (parsed.error) {
        throw new Error(parsed.error);
      }
      const codeOrToken = parsed.code || parsed.consent_token_id || parsed.token;
      if (!codeOrToken) {
        return null;
      }
      const startTime = Date.now();
      const authResponse = await this.exchangeCodeForSession(codeOrToken, _nullishCoalesce(savedVerifier, () => ( void 0)), parsed.state);
      try {
        const cleanUrl = new URL(window.location.href);
        for (const param of ["code", "token", "consent_token_id", "state", "rsid", "scopes", "scope", "app_id", "brand", "status"]) {
          cleanUrl.searchParams.delete(param);
        }
        window.history.replaceState(window.history.state, "", `${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`);
      } catch (e11) {
      }
      await this.recordEvent({
        event: "CONSENT_GRANTED",
        status: "SUCCESS",
        rsid: _optionalChain([authResponse, 'access', _23 => _23.identity, 'optionalAccess', _24 => _24.rsid_display]),
        latency_ms: Date.now() - startTime,
        metadata: {
          brand: this.config.brand,
          mode: "redirect",
          scopes: authResponse.scopes
        }
      }).catch(() => {
      });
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
  async recordEvent(event) {
    try {
      const response = await fetchWithTimeout(this.config.apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          action: "record_event",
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
            ...event.metadata || {}
          }
        })
      });
      return response.ok;
    } catch (e12) {
      return false;
    }
  }
  /**
   * Look up Crockford Base32 RSID format and registry presence (public non-PII check)
   */
  async verifyRsid(rsid) {
    if (!validateRsidFormat(rsid)) {
      return { validFormat: false, found: false };
    }
    try {
      const response = await fetchWithTimeout(this.config.apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ action: "verify", rsid, sdk_version: SDK_VERSION })
      });
      const body = await response.text();
      let data;
      try {
        data = JSON.parse(body);
      } catch (e13) {
        return {
          validFormat: false,
          found: false,
          error: `RSID verification endpoint returned non-JSON (HTTP ${response.status}).`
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
   * Fetches real-time public telemetry metrics for this registered application
   */
  async getMetrics() {
    try {
      const response = await fetchWithTimeout(this.config.apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          action: "get_metrics",
          app_id: this.config.appId,
          sdk_version: SDK_VERSION
        })
      });
      if (response.ok) {
        const text = await response.text();
        try {
          const parsed = JSON.parse(text);
          if (parsed && typeof parsed === "object" && !("error" in parsed)) {
            const totalAuths = Number(_nullishCoalesce(_nullishCoalesce(parsed.total_authentications, () => ( parsed.total_logins)), () => ( 0)));
            const failedCount = Number(_nullishCoalesce(parsed.failed_validations, () => ( 0)));
            return {
              app_id: String(parsed.app_id || this.config.appId),
              brand: typeof parsed.brand === "string" ? parsed.brand : this.config.brand,
              total_authentications: totalAuths,
              active_grants: Number(_nullishCoalesce(parsed.active_grants, () => ( 0))),
              avg_response_time_ms: Number(_nullishCoalesce(parsed.avg_response_time_ms, () => ( 0))),
              failed_validations: failedCount,
              verified_integrity_rate: Number(
                _nullishCoalesce(parsed.verified_integrity_rate, () => ( Math.round(Math.max(totalAuths - failedCount, 0) * 100 / Math.max(totalAuths, 1) * 10) / 10))
              ),
              recent_events: Array.isArray(parsed.recent_events) ? parsed.recent_events : Array.isArray(parsed.events) ? parsed.events : void 0,
              events: Array.isArray(parsed.events) ? parsed.events : void 0
            };
          }
        } catch (e14) {
        }
      }
      const restFilter = buildRegisteredAppsPublicRestFilter(this.config.appId);
      const restUrl = `https://axabpwxfvqsjpyvevaeg.supabase.co/rest/v1/registered_apps_public?${restFilter}&select=*`;
      const dbRes = await fetchWithTimeout(restUrl, {
        headers: {
          apikey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF4YWJwd3hmdnFzanB5dmV2YWVnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAxMDUxNDQsImV4cCI6MjEwNTY4MTE0NH0.GkaTcTRbm59N6NNyry0K6GhAI3wGr69QkLpoZzR1opM"
        }
      });
      if (dbRes.ok) {
        const rows = await dbRes.json();
        if (Array.isArray(rows) && rows.length > 0) {
          const app = rows[0];
          const totalAuths = Number(_nullishCoalesce(app.total_authentications, () => ( 0)));
          const failedCount = Number(_nullishCoalesce(app.failed_validations, () => ( 0)));
          return {
            app_id: String(app.app_id || this.config.appId),
            brand: typeof app.brand === "string" ? app.brand : this.config.brand,
            total_authentications: totalAuths,
            active_grants: Number(_nullishCoalesce(app.active_grants, () => ( 0))),
            avg_response_time_ms: Number(_nullishCoalesce(app.avg_response_time_ms, () => ( 0))),
            failed_validations: failedCount,
            verified_integrity_rate: Math.round(Math.max(totalAuths - failedCount, 0) * 100 / Math.max(totalAuths, 1) * 10) / 10
          };
        }
      }
      return null;
    } catch (e15) {
      return null;
    }
  }
  /**
   * Verifies public application reachability from browser code without handling API secrets.
   * For server API key validation, always use RmasinServer.verifyConnection() on your backend.
   */
  async verifyConnection() {
    const startTime = Date.now();
    const endpoint = this.config.apiUrl;
    try {
      const restFilter = buildRegisteredAppsPublicRestFilter(this.config.appId);
      const restUrl = `https://axabpwxfvqsjpyvevaeg.supabase.co/rest/v1/registered_apps_public?${restFilter}&select=*`;
      const dbRes = await fetchWithTimeout(restUrl, {
        headers: {
          apikey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF4YWJwd3hmdnFzanB5dmV2YWVnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAxMDUxNDQsImV4cCI6MjEwNTY4MTE0NH0.GkaTcTRbm59N6NNyry0K6GhAI3wGr69QkLpoZzR1opM"
        }
      });
      const latencyMs = Date.now() - startTime;
      if (dbRes.ok) {
        const rows = await dbRes.json();
        if (Array.isArray(rows) && rows.length > 0) {
          const app = rows[0];
          return {
            connected: true,
            status: "OPERATIONAL",
            brand: app.brand || this.config.brand,
            app_id: String(app.app_id || this.config.appId),
            app_name: String(app.app_name || "Sovereign Application"),
            connection_tier: String(app.connection_tier || "VERIFIED_PARTNER"),
            review_status: String(app.review_status || "APPROVED"),
            database_connected: true,
            // Browser clients do not hold or verify server secret API keys
            key_valid: false,
            enclave_status: "ONLINE",
            requested_scopes: Array.isArray(app.requested_scopes) ? app.requested_scopes : void 0,
            server_timestamp: (/* @__PURE__ */ new Date()).toISOString(),
            latency_ms: latencyMs,
            gateway_url: endpoint
          };
        }
      }
      const gwRes = await fetchWithTimeout(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          action: "verify_connection",
          app_id: this.config.appId,
          brand: this.config.brand,
          public_check: true,
          sdk_version: SDK_VERSION
        })
      });
      const gwLatency = Date.now() - startTime;
      if (gwRes.ok) {
        const gwJson = await gwRes.json();
        if (gwJson.connected === true) {
          return {
            connected: true,
            status: String(gwJson.status || "OPERATIONAL"),
            brand: gwJson.brand || this.config.brand,
            app_id: String(gwJson.app_id || this.config.appId),
            app_name: gwJson.app_name ? String(gwJson.app_name) : "Sovereign Application",
            connection_tier: gwJson.connection_tier ? String(gwJson.connection_tier) : "VERIFIED_PARTNER",
            review_status: gwJson.review_status ? String(gwJson.review_status) : "APPROVED",
            database_connected: Boolean(_nullishCoalesce(gwJson.database_connected, () => ( true))),
            key_valid: false,
            enclave_status: "ONLINE",
            requested_scopes: Array.isArray(gwJson.requested_scopes) ? gwJson.requested_scopes : void 0,
            server_timestamp: typeof gwJson.server_timestamp === "string" ? gwJson.server_timestamp : (/* @__PURE__ */ new Date()).toISOString(),
            latency_ms: gwLatency,
            gateway_url: endpoint
          };
        }
      }
      return {
        connected: false,
        status: "FAILED",
        brand: this.config.brand,
        app_id: this.config.appId,
        database_connected: false,
        key_valid: false,
        latency_ms: Date.now() - startTime,
        gateway_url: endpoint,
        error: "Application not found in public registry"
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
        error: err instanceof Error ? err.message : "Network error checking public registry"
      };
    }
  }
  /**
   * Builds a shareable public directory URL for an RSID or @username/@handle.
   */
  getShareableProfileUrl(identifier, baseUrl) {
    const clean = String(identifier || "").trim().replace(/^@+/, "");
    const origin = (baseUrl || this.config.portalUrl || OFFICIAL_PORTAL_URL).replace(/\/+$/, "");
    if (!clean) return `${origin}/directory`;
    return `${origin}/u/${encodeURIComponent(clean)}`;
  }
  /**
   * Fetches strictly PUB-visible public dossier data for any Citizen, Institution,
   * Asset, AI Agent, NPC, or System by RSID or @username / reserved handle.
   * No API secret is required; PRV/ADM/CON-only fields are never returned.
   */
  async getPublicProfile(identifier) {
    const clean = String(identifier || "").trim();
    if (!clean) return null;
    try {
      const response = await fetchWithTimeout(this.config.apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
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
    } catch (e16) {
      return null;
    }
  }
  /**
   * Searches the Sovereign Public Directory by RSID, @username, entity name,
   * or bio keyword across all 6 entity classes. Returns only PUB-visible fields.
   */
  async searchPublicProfiles(query = "", options) {
    const empty = {
      query,
      identity_class: _nullishCoalesce(_optionalChain([options, 'optionalAccess', _25 => _25.identityClass]), () => ( null)),
      count: 0,
      results: []
    };
    try {
      const response = await fetchWithTimeout(this.config.apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          action: "public_search",
          query,
          identity_class: _nullishCoalesce(_optionalChain([options, 'optionalAccess', _26 => _26.identityClass]), () => ( null)),
          limit: _nullishCoalesce(_optionalChain([options, 'optionalAccess', _27 => _27.limit]), () => ( 24)),
          app_id: this.config.appId,
          sdk_version: SDK_VERSION
        })
      });
      if (!response.ok) return empty;
      const data = await response.json();
      const results = Array.isArray(_optionalChain([data, 'optionalAccess', _28 => _28.results])) ? data.results : [];
      return {
        query: String(_nullishCoalesce(_optionalChain([data, 'optionalAccess', _29 => _29.query]), () => ( query))),
        identity_class: typeof _optionalChain([data, 'optionalAccess', _30 => _30.identity_class]) === "string" ? data.identity_class : _nullishCoalesce(_optionalChain([options, 'optionalAccess', _31 => _31.identityClass]), () => ( null)),
        count: Number(_nullishCoalesce(_optionalChain([data, 'optionalAccess', _32 => _32.count]), () => ( results.length))),
        results
      };
    } catch (e17) {
      return empty;
    }
  }
  normalizeAuthResponse(raw) {
    const issuedMs = _nullishCoalesce(normalizeEpochMs(_optionalChain([raw, 'access', _33 => _33.identity, 'optionalAccess', _34 => _34.issued_at])), () => ( Date.now()));
    const resolvedExpiresMs = resolveSessionExpiresAtMs(raw);
    const expiresInSec = typeof raw.expires_in === "number" && Number.isFinite(raw.expires_in) ? raw.expires_in : resolvedExpiresMs !== null ? Math.max(0, Math.floor((resolvedExpiresMs - issuedMs) / 1e3)) : 2592e3;
    const expiresMs = _nullishCoalesce(resolvedExpiresMs, () => ( issuedMs + expiresInSec * 1e3));
    const primaryTokenId = String(raw.consent_token_id || raw.token || "");
    return {
      consent_token_id: primaryTokenId,
      token: String(raw.token || primaryTokenId),
      brand: raw.brand || _optionalChain([raw, 'access', _35 => _35.identity, 'optionalAccess', _36 => _36.brand]) || this.config.brand,
      app_id: raw.app_id || _optionalChain([raw, 'access', _37 => _37.identity, 'optionalAccess', _38 => _38.app_id]) || this.config.appId,
      scopes: Array.isArray(raw.scopes) ? raw.scopes : [],
      expires_in: expiresInSec,
      identity: {
        identity_id: String(_optionalChain([raw, 'access', _39 => _39.identity, 'optionalAccess', _40 => _40.identity_id]) || ""),
        rsid_display: String(_optionalChain([raw, 'access', _41 => _41.identity, 'optionalAccess', _42 => _42.rsid_display]) || ""),
        rsid_canonical: String(_optionalChain([raw, 'access', _43 => _43.identity, 'optionalAccess', _44 => _44.rsid_canonical]) || ""),
        identity_class: String(_optionalChain([raw, 'access', _45 => _45.identity, 'optionalAccess', _46 => _46.identity_class]) || "CITIZEN"),
        identity_subclass: _optionalChain([raw, 'access', _47 => _47.identity, 'optionalAccess', _48 => _48.identity_subclass]),
        lifecycle_status: _optionalChain([raw, 'access', _49 => _49.identity, 'optionalAccess', _50 => _50.lifecycle_status]),
        biometric_status: _optionalChain([raw, 'access', _51 => _51.identity, 'optionalAccess', _52 => _52.biometric_status]),
        trust_tier: String(_optionalChain([raw, 'access', _53 => _53.identity, 'optionalAccess', _54 => _54.trust_tier]) || "TIER_1"),
        brand: _optionalChain([raw, 'access', _55 => _55.identity, 'optionalAccess', _56 => _56.brand]) || raw.brand || this.config.brand,
        app_id: _optionalChain([raw, 'access', _57 => _57.identity, 'optionalAccess', _58 => _58.app_id]) || raw.app_id || this.config.appId,
        nation_of_operation: _optionalChain([raw, 'access', _59 => _59.identity, 'optionalAccess', _60 => _60.nation_of_operation]),
        registration_jurisdiction: _optionalChain([raw, 'access', _61 => _61.identity, 'optionalAccess', _62 => _62.registration_jurisdiction]),
        contact_email: _nullishCoalesce(_optionalChain([raw, 'access', _63 => _63.identity, 'optionalAccess', _64 => _64.contact_email]), () => ( null)),
        reserved_handle: _nullishCoalesce(_optionalChain([raw, 'access', _65 => _65.identity, 'optionalAccess', _66 => _66.reserved_handle]), () => ( null)),
        username: _nullishCoalesce(_nullishCoalesce(_optionalChain([raw, 'access', _67 => _67.identity, 'optionalAccess', _68 => _68.username]), () => ( _optionalChain([raw, 'access', _69 => _69.identity, 'optionalAccess', _70 => _70.reserved_handle]))), () => ( null)),
        nickname: _nullishCoalesce(_nullishCoalesce(_optionalChain([raw, 'access', _71 => _71.identity, 'optionalAccess', _72 => _72.nickname]), () => ( _optionalChain([raw, 'access', _73 => _73.identity, 'optionalAccess', _74 => _74.display_name]))), () => ( null)),
        display_name: _nullishCoalesce(_optionalChain([raw, 'access', _75 => _75.identity, 'optionalAccess', _76 => _76.display_name]), () => ( null)),
        bio: _nullishCoalesce(_optionalChain([raw, 'access', _77 => _77.identity, 'optionalAccess', _78 => _78.bio]), () => ( null)),
        description: _nullishCoalesce(_optionalChain([raw, 'access', _79 => _79.identity, 'optionalAccess', _80 => _80.description]), () => ( null)),
        origin: _optionalChain([raw, 'access', _81 => _81.identity, 'optionalAccess', _82 => _82.origin]),
        created_at: _optionalChain([raw, 'access', _83 => _83.identity, 'optionalAccess', _84 => _84.created_at]),
        public_profile: _optionalChain([raw, 'access', _85 => _85.identity, 'optionalAccess', _86 => _86.public_profile]),
        citizen_profile: _optionalChain([raw, 'access', _87 => _87.identity, 'optionalAccess', _88 => _88.citizen_profile]),
        entity_profile: _optionalChain([raw, 'access', _89 => _89.identity, 'optionalAccess', _90 => _90.entity_profile]),
        checksum_verified: Boolean(_nullishCoalesce(_optionalChain([raw, 'access', _91 => _91.identity, 'optionalAccess', _92 => _92.checksum_verified]), () => ( true))),
        issued_at: issuedMs,
        expires_at: expiresMs
      }
    };
  }
  emitSessionChanged(session) {
    if (typeof window === "undefined" || typeof CustomEvent === "undefined") return;
    try {
      window.dispatchEvent(
        new CustomEvent(SESSION_CHANGED_EVENT, {
          detail: { storagePrefix: this.config.storagePrefix, session }
        })
      );
    } catch (e18) {
    }
  }
  /**
   * Normalize timestamps and persist active session safely in storage.
   */
  saveSession(response) {
    const normalized = this.normalizeAuthResponse(response);
    safeLocalSet(`${this.config.storagePrefix}_session`, JSON.stringify(normalized));
    this.emitSessionChanged(normalized);
  }
  /**
   * Get active authenticated session if present and unexpired (handling ms, seconds, ISO strings, and boundary equality).
   */
  getSession() {
    const raw = safeLocalGet(`${this.config.storagePrefix}_session`);
    if (!raw) return null;
    try {
      const data = JSON.parse(raw);
      if (!data || typeof data !== "object" || !data.consent_token_id && !data.token) {
        this.logout();
        return null;
      }
      const expiresAtMs = resolveSessionExpiresAtMs(data);
      if (expiresAtMs !== null && Date.now() >= expiresAtMs) {
        this.logout();
        return null;
      }
      return data;
    } catch (e19) {
      this.logout();
      return null;
    }
  }
  /**
   * Returns true if no valid unexpired session is active.
   */
  isTokenExpired() {
    return this.getSession() === null;
  }
  /**
   * Returns milliseconds remaining until current session token expiration, or null if no active session/TTL.
   */
  getRemainingTtlMs() {
    const session = this.getSession();
    if (!session) return null;
    const expiresAtMs = resolveSessionExpiresAtMs(session);
    if (expiresAtMs === null) return null;
    return Math.max(0, expiresAtMs - Date.now());
  }
  /**
   * Clear local session and one-time redirect state.
   */
  logout() {
    clearRedirectCallbackCacheForPrefix(this.config.storagePrefix);
    safeLocalRemove(`${this.config.storagePrefix}_session`);
    safeSessionRemove(`${this.config.storagePrefix}_state`);
    safeSessionRemove(`${this.config.storagePrefix}_verifier`);
    safeSessionRemove(`${this.config.storagePrefix}_redirect_uri`);
    this.emitSessionChanged(null);
  }
};
var DYNAMIC_RSID_PREFIX_RE = /^RA[CNIASG][0-9]/;
var LEGACY_RSID_PREFIXES = ["RAL", "RMI", "CEL"];
var CROCKFORD_BODY_RE = /^[0123456789ABCDEFGHJKMNPQRSTVWXYZ]+$/;
function validateRsidFormat(rsid) {
  if (!rsid || typeof rsid !== "string") return false;
  const clean = rsid.trim().toUpperCase().replace(/[\s-]+/g, "");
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
var DATABASE_SCHEMAS = {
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

export const AppUser = mongoose.models.AppUser || mongoose.model('AppUser', AppUserSchema);`
};
var INTEGRATION_GUIDE = {
  title: "Log In with RMASIN Integration Guide",
  version: "Schema 0300 \xB7 Protocol 5.1.0",
  portal_url: "https://rmiasin.raltecalv.com",
  steps: [
    {
      step: 1,
      name: "Register Application in Developer Portal",
      description: 'Visit the RMIASIN Developer Portal (https://rmiasin.raltecalv.com/apps), click "Register New Application", and obtain your App ID (e.g. RALTECALV_APP_ACME_5E8D) and API Secret Key.',
      notes: "Never select NATIVE tier unless building an enclave binary. Store your API Key securely in server environment variables."
    },
    {
      step: 2,
      name: "Install Official SDK",
      description: "Add the @rmiasin/auth-sdk package to your project.",
      command: "npm install @rmiasin/auth-sdk"
    },
    {
      step: 3,
      name: "Add Frontend Login Button or Hook",
      description: "Import RmasinLoginButton or useRmasinAuth in your React, Next.js, or Vite frontend to launch the sovereign consent authorization window.",
      example: `<RmasinLoginButton appId={import.meta.env.VITE_RMASIN_APP_ID} brand="RALTECALV" onSuccess={(auth) => fetch('/api/auth/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ consentTokenId: auth.consent_token_id || auth.token }) })} />`
    },
    {
      step: 4,
      name: "Verify Consent Token on Backend Server",
      description: "In your backend server (Express, Next.js Route Handler, Fastify), verify the presented token with RmasinServer.verifyConsentToken(consentTokenId).",
      example: `const verification = await rmasin.verifyConsentToken(consentTokenId); if (!verification.valid) throw new Error('Unauthorized');`
    },
    {
      step: 5,
      name: "Persist User in Your Private Application Database",
      description: "Format credentials using rmasin.toAppDatabaseRecord(verification) and upsert into your app_users table. Never rely on RMIASIN to store your app user profiles.",
      example: `const record = rmasin.toAppDatabaseRecord(verification); await db.app_users.upsert({ where: { rmiasin_identity_id: record.rmiasin_identity_id }, create: record, update: record });`
    },
    {
      step: 6,
      name: "Inspect Live Verification Events in Dashboard",
      description: "Open your Developer App Dashboard (/apps) to view real-time authentication traffic, enclave roundtrip latency, and Crockford RSIDs streaming from verified logins."
    }
  ]
};





























exports.SDK_VERSION = SDK_VERSION; exports.PROTOCOL_VERSION = PROTOCOL_VERSION; exports.OFFICIAL_PORTAL_URL = OFFICIAL_PORTAL_URL; exports.SESSION_CHANGED_EVENT = SESSION_CHANGED_EVENT; exports.UUID_REGEX = UUID_REGEX; exports.isUuidString = isUuidString; exports.buildRegisteredAppsPublicRestFilter = buildRegisteredAppsPublicRestFilter; exports.SOVEREIGN_GATEWAYS = SOVEREIGN_GATEWAYS; exports.detectKeyBrandOrNull = detectKeyBrandOrNull; exports.detectKeyBrand = detectKeyBrand; exports.detectAppIdBrandOrNull = detectAppIdBrandOrNull; exports.detectAppIdBrand = detectAppIdBrand; exports.validateApiKeyFormat = validateApiKeyFormat; exports.SOVEREIGN_CONSENT_SCOPES = SOVEREIGN_CONSENT_SCOPES; exports.DEFAULT_PORTAL_URL = DEFAULT_PORTAL_URL; exports.DEFAULT_API_URL = DEFAULT_API_URL; exports.sha256BytesSync = sha256BytesSync; exports.sha256HexSync = sha256HexSync; exports.toBase64Url = toBase64Url; exports.fetchWithTimeout = fetchWithTimeout; exports.normalizeEpochMs = normalizeEpochMs; exports.resolveSessionExpiresAtMs = resolveSessionExpiresAtMs; exports.prepareForAppDatabase = prepareForAppDatabase; exports.RmasinClient = RmasinClient; exports.validateRsidFormat = validateRsidFormat; exports.DATABASE_SCHEMAS = DATABASE_SCHEMAS; exports.INTEGRATION_GUIDE = INTEGRATION_GUIDE;
//# sourceMappingURL=chunk-UCALJZEK.cjs.map