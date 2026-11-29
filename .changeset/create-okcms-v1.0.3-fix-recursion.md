---
'create-okcms': patch
---

Fix infinite recursion in create-okcms wrapper by resolving @oktis-works/cms via import.meta.resolve