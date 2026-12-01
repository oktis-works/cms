# OkCMS — Product Release Registry

Canonical record of **product versions**: the `version` in the root `package.json`,
mirrored to `CMS_VERSION` and the README title. The product package is private and never
published, so this file — not the npm registry — is the source of truth for which product
versions are already taken.

> npm only tracks package versions (`@oktis-works/cms`, `@oktis-works/validation`, ...),
> which are independent from the product version. A 404 on
> `npm view <package>@<version>` does **not** prove the product version is free.

## Rules

- The next product version is the highest version in this table plus the chosen bump
  (patch for fixes, minor for features, major for breaking). Never reuse a version listed
  here, even when the release was aborted.
- Every release PR adds or updates its row before merge: version, date, status, package
  versions, and notes.
- After the publish workflow, change the status to `published` and record the published
  `@oktis-works/validation` version (see `AGENTS.md` §2 and §2.11).

## Releases

| Product version | Date | Status | Package versions | Notes |
|---|---|---|---|---|
| 2.2.2 | 2026-12-01 | prepared | validation 1.0.10 · database 1.0.4 · admin 1.1.1 · api 1.0.8 · web 1.0.12 · core 1.0.17 · theme-sdk 1.0.11 · theme-runtime 1.0.11 · theme-builder 1.0.13 · cli 2.2.2 | Nested tenant transaction fix; Admin CSP hydration fix. Branch `release/v2.2.2`. |
| 2.2.1 | — | consumed (not published on npm) | — | Product version already used by a previous release; `@oktis-works/cms@2.2.1` was never published. Do not reuse. |
| 2.2.0 | 2026-11-29 | published | validation 1.0.9 · database 1.0.3 · admin 1.1.0 · core 1.0.16 · cli 2.2.0 | Last product release published before 2.2.2. |

Older product history lives in git tags (up to `v0.40.2`) and the package CHANGELOGs; this
registry starts at the 2.x line.
