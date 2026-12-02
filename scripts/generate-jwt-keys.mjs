#!/usr/bin/env node
// CI helper: prints a throwaway but *usable* RS256 key set as JSON.
//
// Why this exists: the workflow used to inline the ~2 KB JWT_KEYS JSON in
// three places. One edit truncated the blob (no closing braces), so sourcing
// `.env` died on an unmatched quote and @oktis-works/config rejected the
// value. Generating the key set at runtime keeps CI's key material valid by
// construction.
//
// The output mirrors what `okcms config` writes to `.env` and satisfies the
// checks in parseJwtKeys(): base64url-encoded PKCS#8/SPKI DER, RSA >= 2048 and
// a sign/verify probe proving the private/public pair matches.
//
// Usage (CI):
//   node scripts/generate-jwt-keys.mjs > .env.jwt_keys

import { createPrivateKey, createPublicKey, generateKeyPairSync, sign, verify } from 'node:crypto';

const kid = process.env['E2E_JWT_KID'] ?? 'e2e-kid';

const { privateKey, publicKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'der' },
  privateKeyEncoding: { type: 'pkcs8', format: 'der' },
});

const keySet = {
  currentKid: kid,
  keys: {
    [kid]: {
      privateKey: Buffer.from(privateKey).toString('base64url'),
      publicKey: Buffer.from(publicKey).toString('base64url'),
      createdAt: Date.now(),
    },
  },
};

// Fail fast, with a clear message, instead of at API boot.
const entry = keySet.keys[kid];
const privateKeyObject = createPrivateKey({
  key: Buffer.from(entry.privateKey, 'base64url'),
  format: 'der',
  type: 'pkcs8',
});
const publicKeyObject = createPublicKey({
  key: Buffer.from(entry.publicKey, 'base64url'),
  format: 'der',
  type: 'spki',
});
const probe = Buffer.from('okcms-jwt-keys-probe', 'utf8');
const signature = sign('sha256', probe, privateKeyObject);
if (!verify('sha256', probe, publicKeyObject, signature)) {
  console.error('generate-jwt-keys: generated pair failed the sign/verify probe');
  process.exit(1);
}

process.stdout.write(JSON.stringify(keySet));
