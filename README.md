# @rmiasin/auth-sdk

Official TypeScript & Universal SDK for **"Log In with RMASIN"** — Sovereign Identity Single Sign-On (SSO), cryptographic OAuth PKCE consent token exchange, Crockford Base32 RSID verification, Public Sovereign Directory queries, real-time telemetry streaming, and application database persistence.

Operates on **RMIASIN Schema 0300 · Protocol 5.1.0** under the authority of the **Raltécalv Sovereign Foundation**.

[![npm version](https://img.shields.io/badge/npm-v5.1.0-emerald.svg)](https://www.npmjs.com/package/@rmiasin/auth-sdk)
[![TypeScript](https://img.shields.io/badge/TypeScript-Ready-blue.svg)](https://www.typescriptlang.org/)
[![Dual ESM/CJS](https://img.shields.io/badge/Module-Dual%20ESM%2FCJS-green.svg)](https://nodejs.org/)
[![License](https://img.shields.io/badge/License-Apache--2.0-orange.svg)](LICENSE)
[![Sovereign Protocol](https://img.shields.io/badge/Protocol-Schema%200300-purple.svg)](https://rmiasin.raltecalv.com)
[![Domain](https://img.shields.io/badge/Domain-rmiasin.raltecalv.com-indigo.svg)](https://rmiasin.raltecalv.com)

---

## Table of Contents

1. [Quick Overview](#quick-overview)
2. [What Is New in v5.1.0](#what-is-new-in-v510)
3. [The 3 Sovereign API Key Types & Dedicated Gateways](#the-3-sovereign-api-key-types--dedicated-gateways)
4. [Core Protocol Invariants & Scope Boundary](#core-protocol-invariants--scope-boundary)
5. [Installation](#installation)
6. [Step-by-Step Integration Guide](#step-by-step-integration-guide)
   - [Step 1: Register Application in Sovereign Portal](#step-1-register-application-in-sovereign-portal)
   - [Step 2: Environment Configuration](#step-2-environment-configuration)
   - [Step 3: Frontend Integration (React, Redirect + PKCE, Vanilla JS)](#step-3-frontend-integration)
   - [Step 4: Backend Token Verification (Node.js / Express / Next.js)](#step-4-backend-token-verification)
   - [Step 5: Persist Users in Your Own Database](#step-5-persist-users-in-your-own-database)
   - [Step 6: Verify Live Gateway Connection](#step-6-verify-live-gateway-connection)
7. [Supported Database Schemas (PostgreSQL, Prisma, Drizzle, Mongoose)](#supported-database-schemas)
8. [Permission Scopes Reference (All 20 Scopes)](#permission-scopes-reference)
9. [Public Sovereign Directory & RSID / `@username` Lookup](#public-sovereign-directory--rsid--username-lookup)
10. [RSID Format Rules (Dynamic Prefixes & Crockford Base32)](#rsid-format-rules)
11. [Complete TypeScript API Reference](#complete-typescript-api-reference)
12. [Error Codes & Troubleshooting](#error-codes--troubleshooting)
13. [Detailed Documentation Index](#detailed-documentation-index)
14. [License & Governance](#license--governance)

---

## Quick Overview

**"Log In with RMASIN"** replaces passwords, credential stuffing, and fragmented social logins with cryptographically verified Crockford Base32 Sovereign Identity IDs (RSIDs) across 6 entity classes: `CITIZEN`, `INSTITUTION`, `ASSET`, `AIAGENT`, `NONPLAYABLECHARACTER`, and `SYSTEM`.

- **Zero Passwords & Browser-Safe**: Citizens authenticate at `https://rmiasin.raltecalv.com/consent` via popup or full-page redirect with RFC 7636 `S256` PKCE and strict CSRF state validation. Browser `RmasinClient` requests use standard `Content-Type: application/json` payloads without custom headers to prevent CORS preflight blocks.
- **Granular 20-Scope Consent**: Applications request only the scopes they need (`identity.rsid_only`, `trust_tier.read`, `profile.identity.read`, etc.) and receive strictly visibility-filtered claims (`PUB` / `CON` only — `PRV` and `ADM` fields are never exposed).
- **Dynamic RSID Validation**: Validates both dynamic class prefixes (`RAI0`–`RAI9`, `RAC0`–`RAC9`, `RAN*`, `RAA*`, `RAS*`, `RAG*`) and legacy prefixes (`RAL`, `RMI`, `CEL`) with Crockford Base32 integrity checks.
- **Public Directory Without Auth**: Resolve shareable dossiers by RSID (e.g. `RAI1-812D-APKV-GTD0`) or handle (e.g. `@novamax` or `novamax`) via `getPublicProfile()` and `searchPublicProfiles()`.
- **Separate App User Tables**: Use `toAppDatabaseRecord()` or `prepareForAppDatabase()` with ready-to-run PostgreSQL, Prisma, Drizzle, and Mongoose schemas.

---

## What Is New in v5.1.0

1. **Browser CORS-Clean Requests**: Removed `x-rmiasin-app-id` and `x-rmiasin-sdk-version` headers from browser `RmasinClient` `POST` calls (all parameters travel in the JSON body), eliminating browser CORS preflight rejections, while the live gateway CORS policy also permits `x-rmiasin-app-id`, `x-rmiasin-api-key`, and `x-rmiasin-sdk-version`.
2. **Dynamic `RAI1-*` / `RAC1-*` Prefix Support**: Replaced the rigid prefix list in `validateRsidFormat()` and `extension-api` with `^RA[CNIASG][0-9]` + legacy `RAL`/`RMI`/`CEL`, fixing false validation failures on `RAI1-*` RSIDs where `I` is part of the prefix rather than the Crockford body.
3. **`@username` & Handle Resolution in `getPublicProfile()`**: `getPublicProfile("@username")` and `getPublicProfile("username")` strip leading `@` and match case-insensitively against `username`, `reserved_handle`, `pearlmind_username`, `nickname`, `display_name`, and entity names under strict Segment-18 privacy gating.
4. **All 20 Live Scopes in `SOVEREIGN_CONSENT_SCOPES`**: Added `identity.class_only`, `lifecycle.status_read`, `biometric.status_read`, and `interop.federation_session` (plus `biometric_status` claim mapping).
5. **Synchronized `DATABASE_SCHEMAS`**: Updated PostgreSQL, Prisma, Drizzle, and Mongoose schemas in `DATABASE_SCHEMAS` to include `identity_subclass`, `lifecycle_status`, `username`, `nickname`, `display_name`, `bio`, `description`, and `profile_data` emitted by `toAppDatabaseRecord()` and `prepareForAppDatabase()`.

---

## Try the SDK & Build with Base44

The current stable SDK release is **v5.1.0**. Try the integration flow in the [Raltécalv RMIASIN SDK tester](https://raltecalvrmiasinsdktester.base44.app), then use the public developer guides in [`docs/`](docs/README.md) when building your application.

You can also give Base44's AI builder the following implementation brief:

```text
Build a secure web app using @rmiasin/auth-sdk v5.1.0.
Use the official developer guides in the docs/ folder and the package API.
Implement browser login, then verify every consent grant on a trusted Node.js
server with RmasinServer before creating an application session. Request only
the scopes the app needs. Store RMASIN_API_KEY in server-side secrets only.
Do not expose API keys in browser code or simulate successful verification.
```

Review generated code and test it in your deployment environment. Confirm the Base44 runtime supports the SDK's React or Node.js entry point before relying on the integration. The tester is an integration aid, not a substitute for server-side verification or application-specific testing.

---

## The 3 Sovereign API Key Types & Dedicated Gateways

The RMIASIN Sovereign Enclave operates **3 brand ecosystems**. The SDK detects your brand automatically from your `apiKey` prefix (`raltecalv_`, `rmiasin_`, `celestial_`) or `appId` prefix (`RALTECALV_APP_`, `RMIASIN_APP_`, `CELESTIAL_APP_`) and routes to the matching gateway URL automatically.

| Brand | Live Key Prefix | Test Key Prefix | App ID Prefix | Gateway Endpoint | Typical Workload |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`RALTECALV`** | `raltecalv_live_` | `raltecalv_test_` | `RALTECALV_APP_` | `https://axabpwxfvqsjpyvevaeg.supabase.co/functions/v1/extension-api?brand=RALTECALV` | Institutional platforms, enterprise portals, foundations, asset registries. |
| **`RMIASIN`** | `rmiasin_live_` | `rmiasin_test_` | `RMIASIN_APP_` | `https://axabpwxfvqsjpyvevaeg.supabase.co/functions/v1/extension-api?brand=RMIASIN` | Civil SSO, citizen identity verification, public directory apps. |
| **`CELESTIAL`** | `celestial_live_` | `celestial_test_` | `CELESTIAL_APP_` | `https://axabpwxfvqsjpyvevaeg.supabase.co/functions/v1/extension-api?brand=CELESTIAL` | Allied system interoperability and cross-realm federation. |

> Both **branded App IDs** (e.g. `RALTECALV_APP_ACME_5E8D`) and **raw UUIDs** work identically across `RmasinClient`, `RmasinServer`, and public REST lookups.

---

## Core Protocol Invariants & Scope Boundary

1. **SSO Authentication & Verification Only**:
   `@rmiasin/auth-sdk` authenticates holders, exchanges consent tokens, verifies RSIDs, and reads public/consented profiles. It **never** mints, registers, or mutates RMIASIN identities. (Game-engine NPC minting and auto-assignment via RSPEARE use separate engine adapters, independent of `@rmiasin/auth-sdk`.)
2. **Keep API Keys Strictly on the Server**:
   Never pass `RMASIN_API_KEY` into `RmasinClient`, `<RmasinLoginButton>`, or browser environment variables (`VITE_*`, `NEXT_PUBLIC_*`). Browser SDK checks use only `appId`. Server verification (`RmasinServer`) requires both `appId` and `apiKey`.
3. **Separate Application User Database**:
   RMIASIN does not host your app's user table. Verify every consent token on your backend with `RmasinServer`, format the claims via `toAppDatabaseRecord(verification)`, and store them in your own database.
4. **Never Falsely Select `NATIVE` Tier**:
   Only verified first-party hardware-attested binaries may register under `NATIVE`. Standard web/backend apps must use `VERIFIED_PARTNER` or `EXTERNAL_DEVELOPER`.

---

## Installation

```bash
npm install @rmiasin/auth-sdk
# or
pnpm add @rmiasin/auth-sdk
# or
yarn add @rmiasin/auth-sdk
# or
bun add @rmiasin/auth-sdk
```

- **Node.js**: `>= 18.0.0` (Dual **ESM** and **CJS** builds + TypeScript `.d.ts` declarations)
- **React**: `>= 18.0.0` (optional peer dependency for `@rmiasin/auth-sdk/react`)

---

## Step-by-Step Integration Guide

```
[1. Browser: RmasinLoginButton / RmasinClient]
        │  opens /consent with S256 PKCE + CSRF state
        ▼
[2. Sovereign Portal: https://rmiasin.raltecalv.com/consent]
        │  popup postMessage OR redirect with ?code=...&state=...
        ▼
[3. Your Backend API: RmasinServer]
        │  verifyConsentToken(id) OR exchangeAuthorizationCode(code, verifier, uri, state)
        ▼
[4. Your Private App DB: app_users]
           toAppDatabaseRecord(verification) -> upsert user & issue app session
```

### Step 1: Register Application in Sovereign Portal

1. Sign in at [https://rmiasin.raltecalv.com](https://rmiasin.raltecalv.com) and open **Developer Apps Dashboard** (`/apps`).
2. Register your application: select Brand (`RALTECALV`, `RMIASIN`, or `CELESTIAL`), Connection Tier (`VERIFIED_PARTNER` or `EXTERNAL_DEVELOPER`), allowed **Redirect URIs**, and minimum **Consent Scopes**.
3. Copy your **App ID** (e.g. `RALTECALV_APP_ACME_5E8D`) and store your **API Secret Key** (`raltecalv_live_...`) on your server only.

### Step 2: Environment Configuration

```dotenv
# Frontend (safe to expose in browser)
VITE_RMASIN_APP_ID=RALTECALV_APP_ACME_5E8D
# Next.js frontend:
# NEXT_PUBLIC_RMASIN_APP_ID=RALTECALV_APP_ACME_5E8D

# Backend ONLY (never expose to browser)
RMASIN_APP_ID=RALTECALV_APP_ACME_5E8D
RMASIN_API_KEY=raltecalv_live_your_secret_key
```

### Step 3: Frontend Integration

#### Option A: React Login Button (`@rmiasin/auth-sdk/react`)

```tsx
import React from 'react';
import { RmasinLoginButton } from '@rmiasin/auth-sdk/react';

export function LoginCard() {
  return (
    <RmasinLoginButton
      appId={import.meta.env.VITE_RMASIN_APP_ID}
      brand="RALTECALV"            // optional: auto-detected from appId
      theme="raltecalv-gold"       // 'sovereign-dark' | 'raltecalv-gold' | 'terracotta' | 'verdigris' | 'celestial-blue' | 'minimal-light'
      size="md"                    // 'sm' | 'md' | 'lg'
      mode="popup"                 // 'popup' | 'redirect'
      scopes={['identity.rsid_only', 'trust_tier.read', 'profile.identity.read']}
      onSuccess={async (auth) => {
        // Always send the consent token to your backend for verification before creating an app session
        const res = await fetch('/api/auth/rmasin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ consentTokenId: auth.consent_token_id || auth.token }),
        });
        if (res.ok) window.location.href = '/dashboard';
      }}
      onError={(err) => console.error('RMASIN login failed:', err.message)}
    />
  );
}
```

#### Option B: React Context Provider & Hook (`<RmasinAuthProvider>` + `useRmasinAuth`)

`<RmasinAuthProvider>` shares one session across your tree, syncs across tabs via `storage` and `rmiasin:session-changed`, auto-clears expired tokens (including zero and negative `expires_in`), and automatically handles OAuth redirect callbacks once per `(storagePrefix, search)`:

```tsx
import React from 'react';
import { RmasinAuthProvider, useRmasinAuth } from '@rmiasin/auth-sdk/react';

export function App({ children }: { children: React.ReactNode }) {
  return (
    <RmasinAuthProvider
      appId={import.meta.env.VITE_RMASIN_APP_ID}
      redirectUri={`${window.location.origin}/auth/callback`}
      scopes={['identity.rsid_only', 'trust_tier.read', 'profile.identity.read']}
    >
      {children}
    </RmasinAuthProvider>
  );
}

export function AccountBar() {
  const { isAuthenticated, user, isLoading, error, loginWithPopup, loginWithRedirect, logout } = useRmasinAuth();

  if (isLoading) return <span>Verifying sovereign session…</span>;

  if (isAuthenticated && user) {
    return (
      <div>
        <span>{user.username ? `@${user.username}` : user.rsid_display} · {user.trust_tier}</span>
        <button onClick={logout}>Disconnect</button>
      </div>
    );
  }

  return (
    <div>
      {error && <p role="alert">{error}</p>}
      <button onClick={() => loginWithPopup()}>Log in (Popup)</button>
      <button onClick={() => loginWithRedirect()}>Log in (Redirect)</button>
    </div>
  );
}
```

#### Option C: Vanilla JS / TypeScript (Popup or Redirect + PKCE)

```ts
import { RmasinClient } from '@rmiasin/auth-sdk';

const rmasin = new RmasinClient({
  appId: 'RALTECALV_APP_ACME_5E8D',
  redirectUri: `${window.location.origin}/auth/callback`,
  scopes: ['identity.rsid_only', 'trust_tier.read', 'profile.identity.read'],
});

// Popup flow
document.getElementById('login-btn')?.addEventListener('click', async () => {
  const auth = await rmasin.loginWithPopup();
  await fetch('/api/auth/rmasin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ consentTokenId: auth.consent_token_id || auth.token }),
  });
});

// Redirect flow (registers S256 PKCE challenge & state, then redirects to /consent)
// rmasin.loginWithRedirect();

// On your /auth/callback page:
const session = await rmasin.handleRedirectCallback();
if (session) {
  console.log('Verified redirect session:', session.identity.rsid_display);
}
```

### Step 4: Backend Token Verification

```ts
import express from 'express';
import { RmasinServer } from '@rmiasin/auth-sdk/node';

const app = express();
app.use(express.json());

const rmasin = new RmasinServer({
  appId: process.env.RMASIN_APP_ID!,
  apiKey: process.env.RMASIN_API_KEY!,
  autoTelemetry: true,
  tokenCacheTtlMs: 10_000, // bounded SHA-256 verification cache (set 0 to disable)
});

// Option 1: Verify consent token submitted after login
app.post('/api/auth/rmasin', async (req, res) => {
  const token = req.body?.consentTokenId || req.body?.consent_token_id || req.body?.token;
  if (typeof token !== 'string' || !token) {
    return res.status(400).json({ error: 'consentTokenId is required' });
  }

  const verification = await rmasin.verifyConsentToken(token);
  if (!verification.valid) {
    return res.status(401).json({ error: verification.error, error_code: verification.error_code });
  }

  const record = rmasin.toAppDatabaseRecord(verification);
  return res.json({ success: true, user: record });
});

// Option 2: Exchange an OAuth redirect code + PKCE codeVerifier server-side
app.post('/api/auth/exchange', async (req, res) => {
  const { code, codeVerifier, redirectUri, state } = req.body;
  const result = await rmasin.exchangeAuthorizationCode(code, codeVerifier, redirectUri, state);
  if (!result.valid) {
    return res.status(401).json({ error: result.error, error_code: result.error_code });
  }
  return res.json(result);
});

// Option 3: Protect API routes with Bearer token + required scopes
app.get(
  '/api/protected',
  rmasin.middleware(['identity.rsid_only', 'trust_tier.read']),
  (req, res) => {
    res.json({
      identity_id: req.rmasinUser!.identity_id,
      scopes: req.rmasinUser!.scopes,
      profile: req.rmasinUser!.profile,
    });
  }
);
```

### Step 5: Persist Users in Your Own Database

`rmasin.toAppDatabaseRecord(verification)` returns a normalized object matching every column in `DATABASE_SCHEMAS`:

```ts
const verification = await rmasin.verifyConsentToken(consentTokenId);
if (!verification.valid) throw new Error(verification.error || 'Unauthorized');

const record = rmasin.toAppDatabaseRecord(verification)!;
// record includes:
// rmiasin_identity_id, rsid_display, rsid_canonical, trust_tier,
// identity_class, identity_subclass, lifecycle_status, brand, app_id,
// granted_scopes, contact_email, nation_of_operation, username,
// nickname, display_name, bio, description, profile_data, verified_at
```

### Step 6: Verify Live Gateway Connection

```ts
const status = await rmasin.verifyConnection();
// status.connected, status.status ("OPERATIONAL"), status.database_connected,
// status.key_valid, status.brand, status.latency_ms, status.error_code
```

> Browser `client.verifyConnection()` checks public reachability (`key_valid: false`, no secrets sent). Always use `RmasinServer.verifyConnection()` on the backend to validate your API key.

---

## Supported Database Schemas

All 4 templates below match `DATABASE_SCHEMAS` exported from `@rmiasin/auth-sdk`, `@rmiasin/auth-sdk/react`, and `@rmiasin/auth-sdk/node`.

### 1. PostgreSQL / Supabase SQL

```sql
CREATE TABLE IF NOT EXISTS app_users (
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

CREATE INDEX IF NOT EXISTS idx_app_users_rmiasin_id ON app_users(rmiasin_identity_id);
CREATE INDEX IF NOT EXISTS idx_app_users_rsid_canonical ON app_users(rsid_canonical);
CREATE INDEX IF NOT EXISTS idx_app_users_app_id ON app_users(app_id);
CREATE INDEX IF NOT EXISTS idx_app_users_username ON app_users(username);
```

### 2. Prisma ORM (`schema.prisma`)

```prisma
model AppUser {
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
}
```

### 3. Drizzle ORM (`schema.ts`)

```ts
import { pgTable, uuid, varchar, text, jsonb, timestamp } from 'drizzle-orm/pg-core';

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
  grantedScopes: jsonb('granted_scopes').$type<string[]>().default([]),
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
});
```

### 4. MongoDB / Mongoose (`AppUserSchema`)

```ts
import mongoose, { Schema } from 'mongoose';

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

export const AppUser = mongoose.models.AppUser || mongoose.model('AppUser', AppUserSchema);
```

---

## Permission Scopes Reference

All **20 scopes** exported in `SOVEREIGN_CONSENT_SCOPES` and typed in `StandardConsentScope`:

| Scope Code | Category | What It Grants |
| :--- | :--- | :--- |
| `identity.rsid_only` | `core` | Public `identity_id`, `rsid_display`, and `rsid_canonical`. |
| `identity.class_only` | `core` | Entity `identity_class` (`CITIZEN`, `INSTITUTION`, `ASSET`, `AIAGENT`, `NONPLAYABLECHARACTER`, `SYSTEM`). |
| `trust_tier.read` | `core` | Verification `trust_tier` (`TIER_1`–`TIER_4` / `TIERONE`–`TIERFOUR`). |
| `entity.status` | `core` | `identity_class`, `identity_subclass`, and `lifecycle_status`. |
| `lifecycle.status_read` | `core` | Active `lifecycle_status` (Segment 23). |
| `biometric.status_read` | `core` | Biometric verification `biometric_status` (Segment 22). |
| `profile.identity.read` | `profile` | Visibility-filtered profile summary (`username`, `nickname`, `display_name`, `bio`, `description`, `reserved_handle`, `public_profile`, `entity_profile`). |
| `contact.email_only` | `core` | Consented `contact_email` routing endpoint. |
| `geography.country_only` | `core` | `nation_of_operation` and `registration_jurisdiction` (no street address). |
| `profile.origin.read` | `profile` | Origin metadata, operational layer, universe/world anchor, and `created_at`. |
| `profile.preferences.read` | `profile` | Public/consented locale & display preferences. |
| `profile.contacts.read` | `profile` | Consent-marked communication channels (`CON` + `PUB`). |
| `profile.affiliations.read` | `profile` | Verified institutional memberships & linkages. |
| `profile.pearlmind.read` | `auxiliary` | PearlMind handle, created characters, and multiverse dossier. |
| `profile.security.read` | `auxiliary` | Public key fingerprint & cryptographic posture. |
| `citizen_profile.read` | `auxiliary` | `CON` + `PUB` Citizen Profile attributes (`citizen_profile`). |
| `rchain.address.derive` | `auxiliary` | Deterministic RChain public address binding (eligible apps only). |
| `telemetry.events.write` | `auxiliary` | Emit signed telemetry events to your Developer App Dashboard. |
| `enclave.proof.verify` | `auxiliary` | Verify zero-knowledge enclave and PKCE proofs. |
| `interop.federation_session` | `auxiliary` | Cross-system federation & interoperability designation (Segment 33). |

---

## Public Sovereign Directory & RSID / `@username` Lookup

No API secret is required to look up strictly `PUB`-visible identity dossiers. Only sealed records (`is_sealed = true`) whose Segment-18 privacy setting permits public directory listing (`PRIVACYSTANDARD`, `INSTITUTIONALCONSENT`, or `PUBLICDIRECTORY` — never `PRIVACYMINIMUM` or private) are returned, and private (`PRV`), consent (`CON`), and admin (`ADM`) fields are never included.

```ts
import { RmasinClient } from '@rmiasin/auth-sdk';

const rmasin = new RmasinClient({ appId: 'RALTECALV_APP_ACME_5E8D' });

// 1. Build shareable portal profile URL (/u/<rsid-or-handle>)
const url = rmasin.getShareableProfileUrl('RAI1-812D-APKV-GTD0');
// -> "https://rmiasin.raltecalv.com/u/RAI1-812D-APKV-GTD0"

// 2. Resolve by RSID, @username, username, reserved_handle, nickname, or entity name
const byRsid = await rmasin.getPublicProfile('RAI1-812D-APKV-GTD0');
const byAtHandle = await rmasin.getPublicProfile('@novamax');
const byPlainHandle = await rmasin.getPublicProfile('novamax');

// 3. Search across all 6 entity classes
const results = await rmasin.searchPublicProfiles('maycomb', {
  identityClass: 'CITIZEN', // optional: CITIZEN | INSTITUTION | ASSET | AIAGENT | NONPLAYABLECHARACTER | SYSTEM
  limit: 20,
});
```

---

## RSID Format Rules

RSIDs are **16-character** Crockford Base32 identifiers formatted in 4 hyphenated groups (`XXXX-XXXX-XXXX-XXXX`):

- **Dynamic class prefixes (`^RA[CNIASG][0-9]`)**:
  - `RAI0`–`RAI9`: Institutions (e.g. `RAI1-812D-APKV-GTD0`, `RAI1-814W-E5J9-17F0`)
  - `RAC0`–`RAC9`: Citizens (e.g. `RAC1-81V4-DC42-T270`)
  - `RAN0`–`RAN9`: Non-Playable Characters (NPCs)
  - `RAA0`–`RAA9`: Assets
  - `RAS0`–`RAS9`: Systems
  - `RAG0`–`RAG9`: AI Agents
- **Legacy prefixes**: `RAL`, `RMI`, `CEL`.
- **Body alphabet**: Crockford Base32 (`0-9`, `A-Z` excluding `I`, `L`, `O`, `U`) after the prefix. Note that `I` inside the `RAI*` prefix is valid; `validateRsidFormat()` validates the prefix separately from the body.

```ts
import { validateRsidFormat } from '@rmiasin/auth-sdk';

validateRsidFormat('RAI1-812D-APKV-GTD0'); // true
validateRsidFormat('RAC1-81V4-DC42-T270'); // true
validateRsidFormat('RAI1-IIII-0000-0000'); // false (I not allowed in body)
```

---

## Complete TypeScript API Reference

### Entry Points
- `@rmiasin/auth-sdk` — Universal / Browser client (`RmasinClient`) + shared crypto, TTL, RSID, brand, scope, and DB schema helpers.
- `@rmiasin/auth-sdk/react` — React context, hook, and button (`<RmasinAuthProvider>`, `<RmasinLoginButton>`, `useRmasinAuth`) + re-exported core helpers.
- `@rmiasin/auth-sdk/node` — Trusted server verification & middleware (`RmasinServer`) + re-exported helpers.

### `RmasinClient` (`@rmiasin/auth-sdk`)
- `new RmasinClient(config: RmasinConfig)`
- `getAuthUrl(options?)` / `getAuthUrlAsync(options?)` -> `{ url, state, verifier, challenge }`
- `registerPkceChallenge(state, challenge, redirectUri?)` -> `Promise<boolean>`
- `loginWithPopup(options?)` -> `Promise<RmasinAuthResponse>`
- `loginWithRedirect(options?)` -> `void`
- `parseRedirectParams()` -> parsed URL params without storage mutation
- `handleRedirectCallback()` -> `Promise<RmasinAuthResponse | null>` (coalesced per `(storagePrefix, search)`)
- `exchangeCodeForSession(code, codeVerifier?, state?)` -> `Promise<RmasinAuthResponse>`
- `verifyConnection()` -> `Promise<ConnectionVerificationResult>` (public reachability only)
- `verifyRsid(rsid)` -> `Promise<{ validFormat: boolean; found: boolean; rsidDisplay?: string; error?: string }>`
- `getShareableProfileUrl(identifier, baseUrl?)` -> `string`
- `getPublicProfile(identifier)` -> `Promise<PublicIdentityRecord | null>`
- `searchPublicProfiles(query?, options?)` -> `Promise<PublicSearchResponse>`
- `recordEvent(payload)` -> `Promise<boolean>`
- `getMetrics()` -> `Promise<AppTelemetryMetrics | null>`
- `getSession()` / `saveSession(response)` / `isTokenExpired()` / `getRemainingTtlMs()` / `logout()`
- `getBrand()` / `getBrandGateway()` / `getAppId()` / `getStoragePrefix()`
- `generatePkcePair()` / `generatePkcePairAsync()` / `generateState()`

### `RmasinServer` (`@rmiasin/auth-sdk/node`)
- `new RmasinServer(config: RmasinServerConfig)`
- `verifyConsentToken(consentTokenId)` -> `Promise<VerifyTokenResult>` (10s timeout, SHA-256 bounded cache, fail-closed on expired/error payloads)
- `exchangeAuthorizationCode(code, codeVerifier?, redirectUri?, state?)` -> `Promise<(Partial<RmasinAuthResponse> & { valid: boolean; error?: string; error_code?: string })>`
- `middleware(requiredScopes?)` -> Express/Connect handler populating `req.rmasinUser`
- `toAppDatabaseRecord(verification)` -> normalized DB record or `null`
- `verifyConnection()` -> `Promise<ConnectionVerificationResult>` (validates partner `apiKey` & DB connectivity)
- `verifyRsid(rsid)` -> `Promise<{ validFormat: boolean; found: boolean; rsidDisplay?: string; error?: string }>`
- `getPublicProfile(identifier)` -> `Promise<PublicIdentityRecord | null>`
- `searchPublicProfiles(query?, options?)` -> `Promise<PublicSearchResponse>`
- `recordTelemetryEvent(payload)` -> `Promise<boolean>`
- `getAppMetrics()` -> `Promise<AppTelemetryMetrics | null>`
- `clearTokenCache()` / `getBrand()` / `getBrandGateway()`

### Standalone Helpers (`@rmiasin/auth-sdk`)
- `SDK_VERSION` (`'5.1.0'`), `PROTOCOL_VERSION` (`'5.1.0'`), `OFFICIAL_PORTAL_URL`, `DEFAULT_PORTAL_URL`, `DEFAULT_API_URL`, `SESSION_CHANGED_EVENT`
- `SOVEREIGN_GATEWAYS`, `SOVEREIGN_CONSENT_SCOPES`, `DATABASE_SCHEMAS`, `INTEGRATION_GUIDE`
- `validateRsidFormat(rsid)`, `validateApiKeyFormat(apiKey, expectedBrand?)`, `detectKeyBrand(apiKey)`, `detectKeyBrandOrNull(apiKey)`, `detectAppIdBrand(appId)`, `detectAppIdBrandOrNull(appId)`
- `isUuidString(value)`, `buildRegisteredAppsPublicRestFilter(appId)`, `normalizeEpochMs(raw)`, `resolveSessionExpiresAtMs(session)`, `prepareForAppDatabase(auth)`
- `sha256BytesSync(data)`, `sha256HexSync(input)`, `toBase64Url(bytes)`, `fetchWithTimeout(url, init?, timeoutMs?)`

---

## Error Codes & Troubleshooting

| Code / Error | Meaning & Fix |
| :--- | :--- |
| `INVALID_API_KEY` | Presented `apiKey` does not match the registered app, or its prefix conflicts with the app's brand (`raltecalv_`, `rmiasin_`, `celestial_`). |
| `APPLICATION_PENDING_APPROVAL` | Your registered app is `PENDING` adjudication. Approve it in `/adjudicator` (Tier Four) before calling authenticated server APIs. |
| `CONSENT_TOKEN_EXPIRED` | The consent token's `expires_at` timestamp has passed. Prompt the user to re-authenticate. |
| `CONSENT_TOKEN_INVALID` / `PKCE_VERIFICATION_FAILED` | Forged, revoked, or mismatched authorization code / PKCE `code_verifier`. Ensure `registerPkceChallenge` and `exchangeAuthorizationCode` use the matching `verifier` and `state`. |
| `OAuth state mismatch or expired callback state` | Redirect callback `state` did not match one-time `sessionStorage`. Call `logout()` only after handling callback, and avoid modifying query params before `handleRedirectCallback()`. |
| `Popup was blocked by browser` | Call `loginWithPopup()` directly inside a user `onClick` handler (do not `await` before calling it), or switch to `mode="redirect"`. |
| `Public profile returns null` (`found: false`) | Either the identity is unsealed, its Segment-18 privacy setting is private (`PRIVACYMINIMUM`), or it has no matching `rsid` / `@username` / `reserved_handle`. |

---

## Detailed Documentation Index

- [docs/README.md](docs/README.md) — Documentation overview & entry points
- [docs/quickstart.md](docs/quickstart.md) — End-to-end 6-step setup (browser + server + DB)
- [docs/react.md](docs/react.md) — React provider, hooks, multi-tab sync, and redirect callbacks
- [docs/node.md](docs/node.md) — Server token verification, PKCE code exchange, middleware, and DB persistence
- [docs/gateways-and-api.md](docs/gateways-and-api.md) — Gateways, 20 scopes, RSID rules, and full export list
- [docs/schema-0300.md](docs/schema-0300.md) — 40-segment RMIASIN Schema 0300 protocol reference

---

## License & Governance

Licensed under the **Apache License, Version 2.0**.
Copyright © 2026 **Raltécalv Sovereign Identity Foundation**. All rights reserved.

- **Official Sovereign Portal**: [https://rmiasin.raltecalv.com](https://rmiasin.raltecalv.com)
- **Developer Documentation**: [https://github.com/raltecalv/rmiasin-auth-sdk/tree/main/docs](https://github.com/raltecalv/rmiasin-auth-sdk/tree/main/docs)
- **Source Code**: [https://github.com/raltecalv/rmiasin-auth-sdk](https://github.com/raltecalv/rmiasin-auth-sdk)
