#!/usr/bin/env bun
// Root entry of @oktis-works/cms.
//
// create-okcms resolves `@oktis-works/cms` to this file and spawns it as the
// real okcms CLI (bin ownership stays with create-okcms — AGENTS §2.8).
// The CLI module self-executes on import, so this stays a side-effect import.
// Libraries consume the SDK through the ./sdk/* subpath exports instead.
import './cli/index.js';
