// @oktis-works/cms - RS256 key provisioning for the guided env flows
//
// JWT_KEYS is the only secret that signs/verifies access tokens. These helpers
// keep the CLI, the scaffold and `okcms dev` in sync with the validation done
// by @oktis-works/config, so a generated value is always bootable.

import { generateJwtKeys, parseJwtKeys } from '../server/config/index.js';

/** Serialized JWT_KEYS value ready to be written to the .env file. */
export function generateJwtKeysValue(): string {
  return JSON.stringify(generateJwtKeys());
}

/** True when the value parses as a usable RS256 key set. */
export function isJwtKeysConfigured(value: string | undefined): boolean {
  const trimmed = value?.trim();
  if (!trimmed) return false;
  try {
    parseJwtKeys(trimmed);
    return true;
  } catch {
    return false;
  }
}

/** Validation message for the guided flows (null means valid). */
export function validateJwtKeysValue(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return 'JWT_KEYS is required — generate an RS256 key pair';
  try {
    parseJwtKeys(trimmed);
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : 'JWT_KEYS is invalid';
  }
}
