---
'@oktis-works/admin': patch
---

Fix double /api/ prefix in server-side auth fetches

- middleware.ts: fetchSsrSession now uses joinApiUrl to avoid double /api/ when PUBLIC_API_URL=/api
- i18n.ts: user locale fetch now uses joinApiUrl for same reason
- Prevents 404 on /api/api/v1/auth/me and /api/api/v1/users/me/locale