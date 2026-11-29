---
'@oktis-works/cms': patch
---

Add theme compatibility CI validator and sync default theme to v2.0.0

- Sync themes/default/theme.json compatibility to ^2.0.0 (was ^1.0.0)
- Add scripts/check-theme-compatibility.mjs validator
- Add check:theme-compat script and CI job step
- Prevents "Theme synchronization failed: theme requires OkCMS ^1.0.0, but current version is 2.0.2"