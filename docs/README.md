# RMIASIN Auth SDK — Developer Documentation

Public developer documentation for [`@rmiasin/auth-sdk`](https://www.npmjs.com/package/@rmiasin/auth-sdk) **v5.1.0**.

The SDK implements **"Log In with RMASIN"**: sovereign Single Sign-On (SSO), RFC 7636 `S256` PKCE consent flows, server-side consent verification, Crockford Base32 RSID validation, and unauthenticated Public Directory lookups across all 6 entity classes (`CITIZEN`, `INSTITUTION`, `ASSET`, `AIAGENT`, `NONPLAYABLECHARACTER`, `SYSTEM`).

It does **not** mint, create, or modify identities (use the [official RMIASIN portal](https://rmiasin.raltecalv.com/) for registration), and it does **not** include game-engine NPC RSPEARE integrations (those ship as separate engine adapters).

## Guides

- [Quickstart](quickstart.md) — Register an app, configure env vars, add login on the client, verify on the server, and persist `app_users`.
- [React integration](react.md) — `<RmasinAuthProvider>`, `<RmasinLoginButton>`, `useRmasinAuth()`, `RmasinClient`, redirect coalescing, and cross-tab sync.
- [Node.js integration](node.md) — `RmasinServer`, `verifyConsentToken()`, `exchangeAuthorizationCode()`, `middleware()`, SHA-256 caching, and `toAppDatabaseRecord()`.
- [Brand gateways and API reference](gateways-and-api.md) — Brand namespaces, CORS-safe browser transport, RSID prefix rules, all 20 scopes, and every export.
- [RMIASIN Schema 0300](schema-0300.md) — 40-segment identity specification reference.

## Package entry points

| Entry point | Runtime | Main exports |
| :--- | :--- | :--- |
| `@rmiasin/auth-sdk` | Browser / Universal | `RmasinClient`, `validateRsidFormat`, `SOVEREIGN_CONSENT_SCOPES`, `DATABASE_SCHEMAS`, `SOVEREIGN_GATEWAYS`, TTL & crypto helpers |
| `@rmiasin/auth-sdk/react` | React 18+ | `<RmasinAuthProvider>`, `<RmasinLoginButton>`, `useRmasinAuth()`, plus core helpers |
| `@rmiasin/auth-sdk/node` | Node.js 18+ | `RmasinServer`, `VerifyTokenResult`, `RmasinMiddlewareUser`, plus core helpers |

SDK/Protocol version (`5.1.0`) and RMIASIN identity schema version (`0300`) are independent version numbers.

## Public repository boundary

This folder contains static Markdown documentation only. It is not imported by the SDK, included in the npm `files` allowlist, or used by the build. Never commit API keys, secrets, or user records here.
