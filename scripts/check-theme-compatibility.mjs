#!/usr/bin/env node
// scripts/check-theme-compatibility.mjs
//
// Validates that every bundled theme (`themes/*`) and plugin (`plugins/*`)
// declares a `compatibility.okcms` range that actually satisfies the product
// version, using real semver instead of a major-only heuristic.
//
// Plugin manifests get two extra assertions because both failures shipped
// silently in the past:
//   - `fieldTypes[].category` must be one of the canonical categories (the field
//     registry drops unknown values, so the type never reaches the Admin);
//   - a plugin that declares Admin extensions must be built by the workspace
//     `build` script (`dist/` is not versioned, so the artifact itself cannot be
//     asserted here — the pipeline that produces it can).

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

// `semver` is a dependency of the CMS package (not hoisted to the workspace
// root), so it is resolved from there instead of from this script.

const ROOT = join(import.meta.dirname, '..');
const THEMES_DIR = join(ROOT, 'themes');
const PLUGINS_DIR = join(ROOT, 'plugins');
const FIELD_TYPE_CATEGORIES = ['basico', 'conteudo', 'escolha', 'relacional', 'estrutura'];
const requireFromCms = createRequire(join(ROOT, 'packages', 'cms', 'package.json'));
const { satisfies, validRange } = requireFromCms('semver');

function listDirectories(dir) {
  if (!existsSync(dir) || !statSync(dir).isDirectory()) return [];
  return readdirSync(dir).filter((entry) => statSync(join(dir, entry)).isDirectory());
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function checkCompatibility(kind, label, manifest, productVersion, errors) {
  const range = manifest.compatibility?.okcms;
  if (typeof range !== 'string' || range.trim().length === 0) {
    errors.push(`${kind} ${label}: missing compatibility.okcms`);
    return;
  }
  if (!validRange(range)) {
    errors.push(`${kind} ${label}: compatibility "${range}" is not a valid semver range`);
    return;
  }
  if (!satisfies(productVersion, range)) {
    errors.push(`${kind} ${label}: compatibility "${range}" does not include product ${productVersion}`);
    return;
  }
  if (manifest.manifestVersion !== undefined && manifest.manifestVersion !== 1 && manifest.manifestVersion !== 2) {
    errors.push(`${kind} ${label}: manifestVersion "${String(manifest.manifestVersion)}" invalid (expected 1 or 2)`);
  }
  console.log(`✓ ${kind} ${label}: ${range} OK`);
}

function checkTheme(label, productVersion, errors) {
  let manifest;
  try {
    manifest = readJson(join(THEMES_DIR, label, 'theme.json'));
  } catch (error) {
    errors.push(`theme ${label}: invalid theme.json — ${error.message}`);
    return;
  }
  checkCompatibility('theme', label, manifest, productVersion, errors);
}

function checkPlugin(label, productVersion, buildScript, errors) {
  let manifest;
  try {
    manifest = readJson(join(PLUGINS_DIR, label, 'manifest.json'));
  } catch (error) {
    errors.push(`plugin ${label}: invalid manifest.json — ${error.message}`);
    return;
  }
  checkCompatibility('plugin', label, manifest, productVersion, errors);

  const fieldTypes = Array.isArray(manifest.fieldTypes) ? manifest.fieldTypes : [];
  for (const fieldType of fieldTypes) {
    const category = fieldType?.category;
    if (typeof category !== 'string' || !FIELD_TYPE_CATEGORIES.includes(category)) {
      errors.push(
        `plugin ${label}: field type "${String(fieldType?.type)}" has category "${String(category)}" (expected ${FIELD_TYPE_CATEGORIES.join(', ')})`
      );
    }
  }

  const declaresAdmin =
    (Array.isArray(manifest.admin?.editors) && manifest.admin.editors.length > 0) ||
    (Array.isArray(manifest.admin?.menuPages) && manifest.admin.menuPages.length > 0) ||
    (Array.isArray(manifest.admin?.metaBoxes) && manifest.admin.metaBoxes.length > 0) ||
    (Array.isArray(manifest.admin?.dashboardWidgets) && manifest.admin.dashboardWidgets.length > 0) ||
    fieldTypes.length > 0;

  if (declaresAdmin && !buildScript.includes(`plugin:build --name ${label}`)) {
    errors.push(
      `plugin ${label}: declares admin components but the workspace build does not run \`okcms plugin:build --name ${label}\` (dist/ is not versioned)`
    );
  }
}

function main() {
  const productPackage = readJson(join(ROOT, 'package.json'));
  const productVersion = productPackage.version;
  const buildScript = String(productPackage.scripts?.build ?? '');
  console.log(`Product version: ${productVersion}\n`);

  const errors = [];
  for (const label of listDirectories(THEMES_DIR)) checkTheme(label, productVersion, errors);
  for (const label of listDirectories(PLUGINS_DIR)) checkPlugin(label, productVersion, buildScript, errors);

  if (errors.length > 0) {
    console.error(`\n✗ ${errors.length} extension(s) failed the compatibility gate:`);
    for (const error of errors) console.error(`  - ${error}`);
    process.exit(1);
  }

  console.log('\nAll themes and plugins are compatible.');
}

main();
