---
'@oktis-works/cms': patch
---

Fix docker container name duplication in applyDockerProjectSuffix

- The regex for 'name:' replacement was matching inside container_name fields
- Added multiline (^$) anchors to only match project-level name: and -p at line start
- Prevents double-suffix like okcms-portfolio-portfolio-postgres