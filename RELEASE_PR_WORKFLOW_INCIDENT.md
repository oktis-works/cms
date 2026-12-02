# OkCMS — Release Workflow Incident and P0/P1/P2 Audit Register

- **Date:** 2026-12-01
- **Repository:** `oktis-works/cms` (public)
- **Product version at the time of the incident:** `2.2.3` (already published to npm)
- **Test branch:** `release/workflow-selftest` (HEAD `02749aa`)
- **Incident PR:** #65 — *"chore(release): v2.2.3 — release branch release/workflow-selftest"*
- **Status of this document:** analysis and plan only. No workflow, branch or PR was modified to
  produce it. Cleanup of PR #65 / the test branch is owned by the repository maintainer.
- **Structure:**
  - **Part I (§1–§9)** — the PR #65 incident: evidence, root causes `RC-1…RC-5`, execution Phases
    0–6, prevention rules.
  - **Part II (§10–§14)** — the consolidated **P0 / P1 / P2** register of the full system audit
    (JWT gate, decorative E2E, fail-open changelog gate, publish verification, toolchain drift,
    provider matrix, lint noise, verification blind spots), each with its own execution phases.

---

## 1. Summary

A throwaway branch `release/workflow-selftest` was pushed to `main`'s tip (`190c06b`, `v2.2.3`) with a
single **empty** commit (`02749aa`, `ci: verify release PR workflow creates the PR automatically`).
The `Create Release PR` workflow did open the PR — issue #4 of
`ISSUES_AND_FIXES_REPORT.md` is genuinely fixed — but the release path is still broken end-to-end:

| What was expected | What actually happened |
|---|---|
| Pushing `release/**` opens a PR **and CI runs on it** | PR #65 opened, but its `pull_request` run (`46679395943`) is stuck at `conclusion: action_required` with **0 jobs** and 0s duration |
| The 5 required checks report on the PR | None reported. `gh pr checks 65` lists only `Create Pull Request to main` (from the `push` run `46679351636`) |
| The PR is mergeable once checks are green | `mergeStateStatus: BLOCKED`; `enforce_admins: true` means not even the maintainer can merge it as-is |
| The PR carries the release diff | `files: []` — the branch tree is identical to `origin/main`; the commit is empty |
| Merging publishes a new version | `2.2.3` is already on npm (`@oktis-works/cms@2.2.3`, `@oktis-works/validation@1.0.11`). Merging would only re-run the publish pipeline for nothing |

So the automation now **creates** a release PR that it cannot get validated, and that carries no
changes. The next real release would hit the same wall unless the identity/token and the guards below
are fixed.

---

## 2. Evidence

### 2.1 PR #65 state

```console
$ gh pr view 65 --json state,mergeStateStatus,files,author,headRefName
{"author":{"is_bot":true,"login":"app/github-actions"},
 "baseRefName":"main","headRefName":"release/workflow-selftest",
 "files":[],"state":"OPEN","mergeable":"MERGEABLE","mergeStateStatus":"BLOCKED"}

$ gh pr checks 65
Create Pull Request to main   pass   10s   .../runs/46679351636/job/142756065152
```

`MERGEABLE` is GitHub's "no textual conflict" answer; `mergeStateStatus: BLOCKED` is the effective one.

### 2.2 The CI run that never started

```console
$ gh run view 46679395943 --json status,conclusion,event,jobs
{"status":"completed","conclusion":"action_required","event":"pull_request","jobs":[]}

$ gh api repos/oktis-works/cms/actions/runs/46679395943 \
    --jq '{event,actor,triggering,conclusion,pull_requests}'
{"event":"pull_request",
 "actor":"github-actions[bot]",
 "triggering":"github-actions[bot]",
 "conclusion":"action_required",
 "pull_requests":[{"number":65,...}]}
```

`action_required` + 0 jobs + 0s is the signature of a run **held for maintainer approval**, not a run
that failed. It is caused by the identity that created the PR: with
`GH_TOKEN: ${{ secrets.RELEASE_PR_TOKEN || github.token }}` and no `RELEASE_PR_TOKEN` secret set,
`gh pr create` authenticates as `github-actions[bot]`, and the resulting `pull_request` event is
attributed to that bot. GitHub holds runs whose triggering actor has no write access to the
repository, so nothing is queued until a maintainer clicks *Approve and run*.

### 2.3 Branch protection (unchanged by the incident, but decisive)

```console
$ gh api repos/oktis-works/cms/branches/main/protection
required_status_checks.strict = true
required_status_checks.contexts = ["Dependency Audit","Dry-run Publish","Lint","Tests","Typecheck"]
required_pull_request_reviews.required_approving_review_count = 0
enforce_admins.enabled = true
required_linear_history.enabled = true
```

Consequences:

1. With `strict: true`, the branch must be **up to date with `main`** and all five contexts must report
   `success`. Because the run never started, the contexts are `missing`, not `pending` — the PR shows
   as blocked forever until the run is approved (or the workflow identity is fixed).
2. With `enforce_admins: true`, nobody can merge PR #65 as it stands. It can only be **closed**.
3. `required_linear_history` rules out merge commits; the release PR must be squash- or
   rebase-merged.

### 2.4 Repository workflow permissions

```console
$ gh api repos/oktis-works/cms/actions/permissions/workflow
{"default_workflow_permissions":"read","can_approve_pull_request_reviews":true}
```

`can_approve_pull_request_reviews: true` is why **creating** the PR works without a PAT. It does not
help with the approval of the *run*, which is the failure here. `default_workflow_permissions: read`
also means every workflow must keep declaring `permissions:` explicitly (the two release workflows
already do).

### 2.5 The branch carries no change

```console
$ git diff --stat origin/main..HEAD
(empty)

$ git show --stat --oneline HEAD
02749aa ci: verify release PR workflow creates the PR automatically
```

Empty commit → `files: []` on the PR → `check-publish-version` and `check-changelog-and-changeset`
could never exercise their real paths either (had the run started).

---

## 3. Root causes

| ID | Root cause | File / setting | Effect |
|---|---|---|---|
| **RC-1** | The release PR is created with `github.token` (no `RELEASE_PR_TOKEN`), so its `pull_request` event is attributed to `github-actions[bot]` and the CI run is held as `action_required` | `.github/workflows/create-release-pr.yml:39`, repository secret `RELEASE_PR_TOKEN` (absent) | The PR can never satisfy the 5 required contexts on its own; a human must approve every run |
| **RC-2** | `create-release-pr.yml` opens a PR for **any** `release/**` push, without checking that the branch has changes or an unconsumed version bump | `.github/workflows/create-release-pr.yml` | Empty/no-op PRs like #65, titled with an already-published version, blocked in protection |
| **RC-3** | `publish-on-merge.yml` fires on **every** merged PR to `main`, with no test that any package version actually advanced | `.github/workflows/publish-on-merge.yml` (`if: github.event.pull_request.merged == true`) | Merging a docs/chore PR launches the full publish chain (build + OIDC publish) for nothing; every merge costs a pipeline and a chance of a red main |
| **RC-4** | The self-test validated "PR is created" but not "CI runs and reports the required contexts"; it used an empty commit and an already-published version, so no gate was exercised | `release/workflow-selftest` procedure | The test gave a false positive: it confirmed one step and hid the blocking one |
| **RC-5** | The workflow has no machine-readable output of the PR number/URL, and `gh label create ... \|\| true` still hides label failures | `.github/workflows/create-release-pr.yml` | Harder to audit; a missing label silently drops `release` tagging (not fatal, but invisible) |

---

## 4. Impact

- **Release blocking (high):** the documented flow in `AGENTS.md` §3 (push `release/**` → PR → CI →
  merge → publish) does not work unattended. A maintainer must approve the held run on every release,
  or the PR stays `BLOCKED`.
- **False green (medium):** the workflow job itself is `success` while the release PR is unvalidated —
  the same class of problem fixed in §4 of `ISSUES_AND_FIXES_REPORT.md`, one layer deeper. A reader of
  the Actions list sees "Create Release PR: success".
- **Wasted publishes (low/medium):** any merged PR triggers the publish pipeline (RC-3).
- **No data risk:** no package was published by this incident (`2.2.3` was already live and the
  pipeline is idempotent), no branch was rewritten, `main` was not touched.

---

## 5. Execution plan

Phases are ordered. Phases 1–3 are code/workflow changes; Phase 4 is the procedure that proves them;
Phase 5 is the release-safety verification required by `AGENTS.md` §16. Do not start a real release
until Phase 4 passes.

### Phase 0 — Containment (owner: maintainer)

PR #65 and `release/workflow-selftest` are handled by the maintainer — this plan assumes it and does
not prescribe it. For the record, the only safe actions are:

- **Close PR #65 without merging.** Merging it would fire `publish-on-merge.yml` for a version that
  is already published and would add an empty commit to `main`.
- **Delete `release/workflow-selftest`** (locally and on the origin). Deleting the head branch closes
  the PR automatically.
- Do **not** delete `.github/workflows/create-release-pr.yml` to "stop the noise" — it is the working
  half of the automation.

**Exit criteria:** no open `release/*` PR with an empty diff; `main` still at `190c06b`.

### Phase 1 — Fix the identity that creates the release PR (RC-1)

The repository setting `can_approve_pull_request_reviews` is already `true`, so creation works; what
is missing is an actor with write access, so the `pull_request` run is not held.

1. Create a credential usable by Actions:
   - **Preferred:** a GitHub App installed on `oktis-works/cms` with *Contents: read* and
     *Pull requests: read/write*, exposed as `RELEASE_PR_TOKEN` (installation token) — or a
     fine-grained PAT with the same scopes, stored as the `RELEASE_PR_TOKEN` repository secret.
   - Alternative: keep `github.token` and accept that a maintainer must approve every release run
     (manual, not automatable — not recommended).
2. Keep the existing fallback expression, but make the fallback **explicit** so an operator sees the
   degraded mode:

   ```yaml
   - name: Resolve PR token
     id: token
     env:
       HAS_TOKEN: ${{ secrets.RELEASE_PR_TOKEN != '' }}
     run: |
       set -euo pipefail
       if [ "$HAS_TOKEN" != "true" ]; then
         echo "::warning::RELEASE_PR_TOKEN is not set; the PR will be created as github-actions[bot] and its CI run will require manual approval."
       fi
   ```

3. Add a hard gate on the release PR state after creation (see Phase 2, step 3) so a held run is
   detected on the spot instead of days later.

**Verification:** `gh api repos/oktis-works/cms/actions/runs/<run> --jq .triggering_actor.login` must
return a user/app with write access, not `github-actions[bot]`, and the PR run must show
`conclusion != action_required` with the five jobs scheduled.

**Exit criteria:** a `push` to a `release/**` branch produces a PR whose `pull_request` run starts
immediately.

### Phase 2 — Guard the PR creation (RC-2, RC-5)

Rewrite the creation step so it refuses to open a PR that cannot be a release:

1. **Require a real diff:** `git diff --quiet origin/main...HEAD` → if empty (or only the workflow's
   own empty commit), log `::notice::Nothing to release` and exit 0 **without creating a PR**.
2. **Require a version that is not already published/consumed:**
   - read `version` from the root `package.json`;
   - if `packages/cli/CHANGELOG.md` already contains `## <version>`, refuse (`::error::`) — this is
     the `AGENTS.md` §2.11 rule that the self-test branch violated;
   - optionally compare with `npm view @oktis-works/cms version` to catch an already published
     version (skip when offline).
3. **Fail loudly and print the PR URL:** drop the `gh pr view ... -q` trick in favour of capturing
   `gh pr create` output, then `echo "pr_url=$url" >> $GITHUB_STEP_SUMMARY` and expose it as a job
   output. Keep `gh pr list` idempotency.
4. **Labels:** use `--label release` only after `gh label list --search release` confirms it exists;
   remove the blanket `|| true` around the label check so an unexpected failure is visible.

Sketch:

```yaml
- name: Detect release content
  id: guard
  run: |
    set -euo pipefail
    git fetch origin main --depth=1
    if git diff --quiet FETCH_HEAD...HEAD; then
      echo "release=false" >> "$GITHUB_OUTPUT"
      echo "::notice::release/** push contains no changes vs main; no PR created."
      exit 0
    fi
    version=$(node -p "require('./package.json').version")
    if grep -q "^## ${version}$" packages/cli/CHANGELOG.md; then
      echo "::error::packages/cli/CHANGELOG.md already has a '## ${version}' entry; bump the product version first."
      exit 1
    fi
    echo "release=true" >> "$GITHUB_OUTPUT"
```

**Exit criteria:** pushing an empty `release/**` branch creates no PR and the job explains why;
pushing a branch with a real change still creates exactly one PR.

### Phase 3 — Gate the publish trigger (RC-3)

`publish-on-merge.yml` must not run the whole publish chain when no publishable version changed.

1. Compute whether any relevant `package.json` version differs from `main~1` (the commit before the
   squash/rebase merge), e.g. `git diff --name-only HEAD~1 HEAD -- '**/package.json'` plus a version
   comparison against `npm view <pkg> version`.
2. Skip the `repository_dispatch` when nothing advanced, with a `::notice::No version advance; publish skipped.`
3. Keep the `merged == true` condition; do not allow `workflow_dispatch` on this one.

Rule of thumb: **publish is a consequence of a version advance, not of a merge.** Merging docs,
chores or workflow fixes must be able to land without touching npm.

**Exit criteria:** merging a docs-only PR to `main` produces zero `Publish` runs; merging a PR that
bumps any package version still produces exactly one.

### Phase 4 — Self-test that actually exercises the gate (RC-4)

Use a disposable branch that can pass every gate, so the five contexts really report.

1. Create `release/v0.0.0-selftest` from `main`.
2. Add a **patch changeset** for one low-risk package (e.g. `@oktis-works/validation`) and run
   `bun run version-packages`, then bump the root `package.json` to the next free patch, then
   `bun run sync-version --write` and `bun run sync-version`.
3. Commit (`chore(release): vX.Y.Z-selftest`) and push.
4. Confirm, in order:
   - `Create Release PR` created **one** PR and its step summary contains the URL;
   - the PR's `pull_request` run is **not** `action_required` and has the five jobs;
   - all required contexts report `success` and `mergeStateStatus` becomes `CLEAN`;
   - `check-publish-version` and `check-changelog-and-changeset` ran (they are skipped for empty
     diffs — that is precisely why #65 passed nothing).
5. **Do not merge.** Close the PR, delete the branch, and revert the local commits
   (`git reset --hard origin/main`) so no selftest version reaches `main`.

**Exit criteria:** the checklist above is green on a branch that is not the real release, and the
branch is gone afterwards. Never test this on the release that matters.

### Phase 5 — Verification and regression suite

Run after Phases 1–3, before opening the real release PR:

```bash
git status --short                    # expect clean
bun run sync-version                  # 3 anchors agree + README title
cs="$(node -p "require('./package.json').version")"
grep -n "^## ${cs}$" packages/cli/CHANGELOG.md      # §2.11 product history entry
npm view @oktis-works/validation version            # must be BELOW packages/validation/package.json
npm view create-okcms version                       # scaffold anchor sanity (§2.8)

# workflows are valid YAML and the guard logic is reachable
bunx --bun yaml-lint .github/workflows/create-release-pr.yml .github/workflows/publish-on-merge.yml \
  || python3 -c "import sys,yaml;[yaml.safe_load(open(f)) for f in sys.argv[1:]]" \
     .github/workflows/create-release-pr.yml .github/workflows/publish-on-merge.yml
```

Then the full `AGENTS.md` §16 sequence (`test:run`, `check:api-drift`, `audit:contracts`,
`check:provider-matrix`, `test:postgres`, `build`, upgrade acceptance, `typecheck`, `lint`) — the
workflow files do not need it, but the release branch that follows does.

Behavioural acceptance:

| # | Scenario | Expected |
|---|---|---|
| 1 | push `release/**`, no diff vs `main` | exit 0, `::notice::`, **no PR** |
| 2 | push `release/**`, diff but `## <version>` already in the CLI changelog | exit 1, `::error::`, **no PR** |
| 3 | push `release/**` with a new version | exactly one PR, URL in the job summary |
| 4 | that PR | `pull_request` run starts immediately (5 jobs), not `action_required` |
| 5 | merge a docs-only PR | no publish run |
| 6 | merge a version-bumping PR | exactly one publish run, npm publishes |

### Phase 6 — Documentation and rollback

- Add a short note to `AGENTS.md` §3 (release flow) stating: the release PR is created with
  `RELEASE_PR_TOKEN`; if that secret is missing the run will require manual approval; and that a
  `release/**` branch with no diff produces no PR by design.
- If any guard misfires during a real release, revert the workflow file alone
  (`git revert <sha> -- .github/workflows/create-release-pr.yml`) and open the PR manually with
  `gh pr create --base main --head release/vX.Y.Z --label release`; the publish chain does not depend
  on the PR having been automated.

---

## 6. Prevention — rules so this does not happen again

These are permanent operational rules, not one-off fixes. Each one maps to a failure observed in
PR #65.

### 6.1 Rules for whoever cuts a release

1. **Never push a `release/**` branch that is identical to `main`.** Check before pushing:
   `git diff --stat origin/main..HEAD` must list the bump/changeset files. An empty commit or a branch
   updated only by a no-op merge produces a PR that cannot pass protection (RC-2).
2. **Never reuse a product version.** Before pushing, `grep -n "^## $(node -p "require('./package.json').version")" packages/cli/CHANGELOG.md`
   must return nothing (AGENTS §2.11). PR #65 was titled `v2.2.3` while `2.2.3` was already published.
3. **Confirm the checks, not the job.** After opening the PR run `gh pr checks <n>`; the five contexts
   `Tests`, `Typecheck`, `Lint`, `Dry-run Publish`, `Dependency Audit` must appear. A PR with only the
   `Create Pull Request to main` check is **not** a validated PR — that check belongs to the `push`
   run, not to the PR run (RC-1).
4. **`action_required` is never "passing".** It means the run waits for a human. Treat any
   `conclusion: action_required`, `jobs: []` run as a blocked release and resolve the identity
   (Phase 1) instead of approving it by reflex.
5. **Merge state, not mergeability.** `mergeable: MERGEABLE` only means "no conflicts". The gate is
   `mergeStateStatus: CLEAN`. `BLOCKED` + `enforce_admins: true` means the PR cannot be merged by
   anyone until the contexts report.
6. **Only squash/rebase.** `required_linear_history: true` rejects merge commits; do not plan a
   "Create a merge commit" release.
7. **Merge is not a publish trigger.** Expect a publish only when a package version advanced. If a
   docs/chore PR fires a publish run, the guard from Phase 3 is missing or broken (RC-3).
8. **Test on throwaway branches only.** A workflow test must use `release/v0.0.0-selftest`-style
   branches with a real changeset, and must be closed and deleted afterwards. Never let the first
   exercise of a release gate be the release that matters (RC-4).

### 6.2 Rules for whoever edits the workflows

1. **No silent credential fallbacks in automation.** `secrets.RELEASE_PR_TOKEN || github.token` hides
   the degraded mode. Either fail when the dedicated token is missing, or emit a `::warning::` that
   names the consequence (CI run will require manual approval).
2. **No blanket `|| true` on anything that creates a release artifact** (PR, tag, dispatch). Keep it
   only where idempotency is guaranteed (`gh label create`, `gh pr list`).
3. **Every automatic PR must echo its URL** into `$GITHUB_STEP_SUMMARY` and a job output, so a human
   can verify it from the Actions page without querying the API.
4. **Guard before acting.** Any workflow that opens a PR or dispatches a publish must first compute
   "is there something to release?" (diff vs `main` + version not yet in `packages/cli/CHANGELOG.md`
   + package version ahead of npm). Refuse with `::error::` and a non-zero exit otherwise.
5. **Keep branch-protection expectations in the workflow.** The `check-publish-version` and
   `check-changelog-and-changeset` jobs exist precisely for release PRs; a test branch that skips
   them proves nothing.

### 6.3 Proposed automated guard (recommended)

Add `scripts/check-release-branch.mjs`, usable both locally and inside `create-release-pr.yml`:

- `--base origin/main` → fails when `git diff --quiet <base>...HEAD`;
- fails when `## <root version>` already exists in `packages/cli/CHANGELOG.md`;
- fails when a changed package's local version equals `npm view <pkg> version` (AGENTS §2.7);
- warns when the branch contains commits but no `.changeset/*.md` and no version bump;
- exits `0` with `Nothing to release` when the branch is intentionally a no-op (used only to skip
  the PR creation, never to skip CI on a real release).

Wire it as the first step of `create-release-pr.yml` (so the PR is either valid or absent) and as an
optional `pre-push` helper for maintainers.

### 6.4 Post-incident smoke test (run once after Phases 1–3)

| Scenario | Command | Expected |
|---|---|---|
| Empty release branch | push `release/v0.0.0-empty` | no PR, `::notice::Nothing to release` |
| Already-consumed version | push `release/v2.2.3-replay` | `::error::`, exit 1, no PR |
| Real release branch | push `release/v0.0.0-selftest` | 1 PR, 5 contexts reported, `CLEAN` |
| Held-run detection | `gh run view <id> --json conclusion` | never `action_required` |
| Merge docs-only PR | open + merge a typo PR | zero publish runs |
| Merge version bump | merge the selftest PR (only in a sandbox) | exactly one publish run |

Document the outcome of this table in the release PR body, so the next maintainer sees that the
release path was exercised, not assumed.

---

## 7. Checklist

### Phase 1 — identity
- [ ] `RELEASE_PR_TOKEN` created (App installation token or fine-grained PAT: Contents read, PRs write)
- [ ] Secret stored as `RELEASE_PR_TOKEN` on `oktis-works/cms`
- [ ] Warning step added for the degraded `github.token` path
- [ ] Triggering actor of a test run is not `github-actions[bot]`

### Phase 2 — PR guards
- [ ] Empty diff vs `main` → no PR, `::notice::`
- [ ] Version already in `packages/cli/CHANGELOG.md` → `::error::`, exit 1
- [ ] PR URL echoed to step summary / job output
- [ ] Label check no longer swallowed by a blanket `|| true`
- [ ] Idempotency preserved (one PR per branch, re-push updates it)

### Phase 3 — publish gate
- [ ] `publish-on-merge.yml` compares versions before dispatching
- [ ] Docs-only merge → no publish run
- [ ] Version bump merge → exactly one publish run

### Phase 4 — selftest
- [ ] `release/v0.0.0-selftest` opened a PR with the 5 contexts green and `CLEAN` state
- [ ] PR closed, branch deleted, local reset to `origin/main`

### Phase 5 — verification
- [ ] `bun run sync-version` passes
- [ ] `scripts/check-release-branch.mjs` (if adopted) passes on the release branch
- [ ] `packages/cli/CHANGELOG.md` has `## <version>`
- [ ] `@oktis-works/validation` local version > npm
- [ ] Workflows parse (`yaml.safe_load`)
- [ ] Acceptance table (6 scenarios) satisfied

---

## 8. What could not be verified from this environment

- **Whether the `RELEASE_PR_TOKEN` secret exists.** GitHub does not return secret contents, and
  `gh secret list` requires admin rights on the repository; treat the token as *not configured*
  until Phase 1 confirms it.
- **The org-level Actions policy** behind the `action_required` decision (repository policy is
  visible: `default_workflow_permissions: read`, `can_approve_pull_request_reviews: true`). The held
  run is consistent with the bot-actor rule described in §2.2, but the org setting itself was not
  read.
- **A live re-test of the fix.** No workflow change was made, so nothing in Phases 1–4 has been
  executed; they must run on a disposable branch first.
- **PR #65 itself.** Left untouched (owner: maintainer). This document does not close, merge or edit
  it.

---

## 9. Related documents

- `ISSUES_AND_FIXES_REPORT.md` §4 — the original `|| true` bug that this incident proved fixed at the
  creation step, still unfixed at the run-approval and publish-trigger steps.
- `AGENTS.md` §3 — release flow and required checks; §2.11 — product version history in
  `packages/cli/CHANGELOG.md`.

---

# Part II — Consolidated audit register (P0 / P1 / P2)

Everything in this part was re-verified against the current tree (`2.2.3`, HEAD `02749aa`) at the
line numbers quoted. Severity means:

- **P0** — the check or gate claims to protect something and does not; a defect can ship with a
  green pipeline, or the system accepts credentials that cannot work.
- **P1** — release automation reports success it did not achieve, or the toolchain used to build and
  publish differs from the declared one.
- **P2** — noise, documentation and verification gaps that hide P0/P1 regressions.

| ID | Sev | Problem | One-line fix |
|---|---|---|---|
| **P0-1** | 🔴 | `JWT_KEYS` is only checked structurally — random base64 passes the production boot gate | Decode + parse the keys with `node:crypto` and sign/verify a probe |
| **P0-2** | 🔴 | CI E2E and migrations are decorative (`\|\| echo`, `\|\| true`) | Remove the masks; publish logs and fail the job |
| **P0-3** | 🔴 | Changelog/changeset gate checks **nothing** in CI (no `main` ref → empty list, exit 0) | Resolve the base ref explicitly, fail closed, include `apps/*` |
| **P1-1** | 🟠 | Release PR run is held (`action_required`) and publish fires on any merge | Part I, `RC-1…RC-5` |
| **P1-2** | 🟠 | Publish "final verification" only prints ⚠️ — never fails | `exit 1` on a real mismatch, exact-version check |
| **P1-3** | 🟠 | Bun pinned three different ways (1.3.14 vs 1.4.4 vs `engines >=1.4.4`) | One pin, enforced by a script |
| **P1-4** | 🟠 | `check-provider-matrix.mjs` prints `migrationCount: 0` hardcoded | Count real migration files and fail on zero |
| **P1-5** | 🟠 | `doctor`/`deploy` do not require `PUBLIC_WEB_URL`; JWT check inherits P0-1 | Make it required in production, add deploy preflight |
| **P2-1** | 🟡 | 1,676 lint warnings bury real ones; `.oxlintignore` misses nested `dist/` | Globs for `**/dist/**`, warning budget in CI |
| **P2-2** | 🟡 | `.env.example` has an empty `JWT_KEYS` and CI appends a second one | Single writer for `.env`, precedence documented |
| **P2-3** | 🟡 | Postgres acceptance and CSP/preview cannot be verified in this environment | Documented commands + operator checklist |
| **P2-4** | 🟡 | `themes/default/dist/.versions/**` is tracked on purpose | Document the exception, do not "clean" it |

---

## 10. P0 — gates that do not gate

### P0-1 🔴 `JWT_KEYS` is validated structurally only

**Symptom.** A key set made of arbitrary base64 strings passes validation. Production boots with
unusable keys, so every issued token is unverifiable and login fails at runtime instead of at deploy.

**Evidence.**

```ts
// packages/config/src/index.ts:394 — parseJwtKeys()
if (typeof key.privateKey !== 'string' || !key.privateKey) throw ... // presence only
if (typeof key.publicKey !== 'string' || !key.publicKey) throw ...   // presence only
```

No base64url decode, no DER parse, no key-type check, no length check, no pair match. The comment
above it claims "not a usable RS256 key set", which the code does not test.

`isJwtKeysConfigured()` (`packages/config/src/index.ts:449`) is just a try/catch around it, and every
gate reuses it:

| Consumer | File:line | Consequence |
|---|---|---|
| API boot | `apps/api/src/index.ts:128-142` | production exits FATAL only for structurally invalid values |
| `okcms deploy` preflight | `packages/cli/src/deploy.ts:66` | deploys with keys that cannot sign |
| `okcms doctor` | `packages/cli/src/doctor.ts:86` | reports ✓ for garbage |
| `okcms dev` | `packages/cli/src/dev.ts:392` | no warning |
| env wizard | `packages/cli/src/wizard-env.ts:331` | accepts garbage as "configured" |

The weak check is even exercised by CI with a fabricated value:
`.github/workflows/ci.yml:133` appends a `JWT_KEYS` whose `privateKey`/`publicKey` are placeholder
base64 (decoding them fails in `crypto.createPrivateKey`), and the E2E stack boots with it.

**Definitive fix.**

1. In `parseJwtKeys()` (or a new `assertUsableKeySet()` called by it), for every entry:
   - `const der = Buffer.from(value, 'base64url')`;
   - `crypto.createPrivateKey({ key: der, format: 'der', type: 'pkcs8' })` and
     `createPublicKey({ key: pubDer, format: 'der', type: 'spki' })` — wrap failures in a message that
     names the `kid`;
   - assert `asymmetricKeyType === 'rsa'` and `modulusLength >= 2048`;
   - prove the pair matches: `crypto.sign('sha256', probe, priv)` then
     `crypto.verify('sha256', probe, pub, sig)`; reject on mismatch.
2. Cache the verdict per raw string (a module-level `Map<string, true>`) so the API boot does not
   re-derive RSA keys per call.
3. Replace the fabricated CI value with a real pair generated by
   `node -e "import('./packages/config/dist/index.js')..."` or the existing `okcms dev` generator, and
   keep it in a workflow-level `env:` instead of appending a second line to `.env` (see P2-2).

**Regression tests.** `packages/config/src/index.test.ts`: random base64url of the right length →
throws; truncated DER → throws; mismatched private/public pair → throws; RSA-1024 → throws; valid
2048 pair → accepted. `apps/api` boot test: `NODE_ENV=production` + garbage keys → `process.exit(1)`.

**Acceptance.** `node -e` with a fabricated key set is rejected by `isJwtKeysConfigured`; the CI E2E
uses a cryptographically valid pair; `okcms doctor` fails on the fabricated value.

### P0-2 🔴 CI E2E and migrations cannot fail

**Evidence.**

```yaml
# .github/workflows/ci.yml
135: run: bunx @oktis-works/cms db:migrate || true
137: run: bunx @oktis-works/cms user:create ... || true
163: run: ... node e2e-admin.mjs || echo "⚠️  E2E Admin falhou (não bloqueia)"
165: run: ... node e2e-plugin-field-types.mjs || echo "⚠️  ... (não bloqueia)"
167: run: bunx @oktis-works/cms theme:build --name default --themes-dir themes || true
169: run: ... node e2e-theme-build-activation.mjs || echo "⚠️  ... (não bloqueia)"
173: kill $API_PID $ADMIN_PID $WEB_PID 2>/dev/null || true   # legitimate cleanup
```

Every one of these steps exits 0 regardless of outcome, so the "E2E Tests" job is green even when
the admin does not load, the plugin field types are broken, or the migration fails to apply.

**Definitive fix.**

1. Drop `|| true` from lines 135/137/167 and drop `|| echo` from 163/165/169.
2. Capture server logs (`apps/api`, `apps/admin`, `apps/web`) to files and add, at the end of the job:

   ```yaml
   - name: Upload server logs
     if: failure()
     uses: actions/upload-artifact@v4
     with: { name: e2e-server-logs, path: .e2e-logs/ }
   ```
3. Keep `|| true` only on the `kill` cleanup step, where a missing PID is expected.
4. Split the three E2E scripts into separate steps (already are) so a failure names the scenario.

**Regression proof.** On a throwaway PR, make `e2e-admin.mjs` assert something false; CI must go red.
This is the only way to know the removal worked.

**Acceptance.** Zero `|| echo` and zero non-cleanup `|| true` under `E2E Tests`; job fails when a
scenario fails; logs are downloadable on failure.

### P0-3 🔴 The changelog/changeset gate is a no-op in CI

**Symptom.** `check-changelog-and-changeset` is a required check, and it passes for every PR without
looking at a single package.

**Evidence.**

```js
// scripts/check-changelog-and-changeset.mjs:60
const diffOutput = execSync('git diff --name-only main...HEAD', { cwd: ROOT }).trim();
...
} catch {
  // "If main does not exist or diff fails, consider all packages"
  console.warn('Could not diff with main — checking all packages.');
}
// changedPackages remains [] — the loop below iterates zero times, errors stays empty, exit 0
```

The comment says "checking all packages"; the code sets nothing, so the report is a lie. In CI,
`actions/checkout@v7` (`ci.yml:240`) defaults to `fetch-depth: 1`, which fetches only the merge ref —
**there is no local `main`**, so the catch branch is the normal path on every PR. The same script also
only matches `^packages\/([^\/]+)\/`, so changes under `apps/admin`, `apps/api`, `apps/web` and the
root `package.json` are invisible even when the diff works.

**Definitive fix.**

1. Resolve the base explicitly and fail closed:

   ```js
   const base = process.env.GITHUB_BASE_REF || 'main';
   const candidates = [`origin/${base}`, base];
   // fetch if needed, then require the ref; do not swallow the error
   if (!resolved) { console.error(`::error::Cannot resolve base ref ${base}`); process.exit(1); }
   ```
2. Use three-dot diff against the resolved ref (`origin/${base}...HEAD`) and set
   `changedPackages` from it; never leave it empty on error.
3. Match `^(packages|apps)\/([^\/]+)\/` and map each directory to its real package name from that
   directory's `package.json` (so `apps/admin` → `@oktis-works/admin`).
4. Treat "no changed packages" as success **only** when the diff is genuinely empty, and say so in the
   log (`checked 0 packages — no source changes`).

**Regression tests.** `scripts/check-changelog-and-changeset.test.mjs` (or a `--self-test` flag):
`--base-ref does-not-exist` → exit 1; a modified `apps/admin` file with no changeset → exit 1;
a doc-only change → exit 0 with an explicit log line.

**Acceptance.** The CI job log names how many packages were checked; deleting the changeset from a
package-changing PR turns the check red.

---

## 11. P1 — automation that reports success it did not achieve

### P1-1 🟠 Release PR run held + publish on any merge

Fully documented in **Part I** (`RC-1…RC-5`, Phases 1–3, rules in §6). Not repeated here.

### P1-2 🟠 Publish verification never fails

**Evidence.** `.github/workflows/publish.yml:127` and `:229` print
`echo "⚠️  $name: esperado $version, latest no registry = $latest"` and continue. If the tarball was
skipped (version already published), the job is green and the release is silently incomplete — the
exact failure mode `AGENTS.md` §2.7 describes for `@oktis-works/database@1.0.0`.

**Fix.**

1. Collect mismatches in an array; after the loop `exit 1` with the full list.
2. Compare the **exact** version (`npm view "$name@$version" version`), not `latest` — `latest` can be
   ahead for a reason unrelated to this release.
3. Retry 3× with 10s/30s/60s backoff before declaring a mismatch (registry propagation).
4. Keep a non-fatal warning only for packages intentionally not published (private).

**Acceptance.** A run that skips a version exits non-zero and names it; a healthy run is unchanged.

### P1-3 🟠 Toolchain pinned three ways

| Place | Value |
|---|---|
| `package.json:9` `engines.bun` | `>=1.4.4` |
| `package.json:76` `packageManager` | `bun@1.3.14` |
| `.github/actions/setup-project/action.yml:14` | `1.4.4` |
| `.github/workflows/ci.yml:261` (dry-run publish) | `1.3.14` |
| `.github/workflows/publish.yml:59,164` | `1.3.14` |

So the code is built in CI with 1.4.4 and published/validated with 1.3.14, while the repo declares
both `>=1.4.4` and `1.3.14`. A lockfile written by one version is not guaranteed to install
identically under the other.

**Fix.** Pick one version (1.4.4, matching `engines`), set `packageManager` to it, replace every
explicit `bun-version` with that single value, and add `scripts/check-toolchain.mjs` that fails when
`packageManager`, `engines.bun` lower bound and every `bun-version:` occurrence disagree. Wire it into
`bun run audit:contracts`.

**Acceptance.** `grep -rn bun-version .github` yields one value; the guard passes; a deliberate edit
fails the guard.

### P1-4 🟠 Provider matrix output is fabricated

**Evidence.** `scripts/check-provider-matrix.mjs:10` ends with
`console.log(JSON.stringify({ ok: true, providers: ['postgres'], migrationCount: 0 }))`. The script
checks the driver, `schema.sql` and the `postgres:16` service, then reports a migration count it never
computed — so a CI log says "0 migrations" forever.

**Fix.** Count `packages/database/src/migrations/**` (or wherever the runner reads them from), fail
when the count is 0 or when a migration file has no header, and report the real number together with
the highest version.

**Acceptance.** The JSON shows the true count; adding a migration changes it.

### P1-5 🟠 Deploy/doctor do not require the variables the product needs

**Evidence.** `packages/cli/src/doctor.ts:100-107` registers `public-web-url` with `required: false`,
while `AGENTS.md` §2.9 and the preview fix make it mandatory in production; `deploy.ts` validates only
`JWT_KEYS` (and, per P0-1, weakly) before deploying.

**Fix.** In `okcms deploy`, add a preflight that fails when `NODE_ENV`/target is production and
`PUBLIC_WEB_URL`/`PUBLIC_API_URL` are missing or not absolute `http(s)`; in `doctor`, mark
`public-web-url` required for production and keep it informational for dev. Reuse the single
validation from P0-1 for JWT.

**Acceptance.** `okcms deploy --target production` with a relative `PUBLIC_WEB_URL` refuses to start;
`okcms doctor` exits non-zero on the same input.

---

## 12. P2 — noise, documentation and verification gaps

### P2-1 🟡 Lint noise hides real warnings

`bun run lint` currently reports **0 errors and 1,676 warnings**, dominated by minified theme bundles.
`.oxlintignore` contains a bare `dist/`, which does not exclude `themes/default/dist/**` or
`packages/create-okcms/dist/**`. Fix: add `**/dist/**`, `**/.astro/**`, `themes/**/dist/**`; then add
a `--deny-warnings` run for `packages/**/src` and `apps/**/src` so the warning budget cannot grow.

**Acceptance:** warning count for `src` trees is 0 (or a checked-in budget), theme artifacts ignored.

### P2-2 🟡 `.env` has two competing `JWT_KEYS` in CI

`.env.example` ships `JWT_KEYS=` (empty) and `.github/workflows/ci.yml:133` appends a second
`JWT_KEYS=` line. Bun's env loader honours the **last** occurrence (verified locally with a duplicate
key: the later value wins), so the effective value depends on write order. Fix: `.env.example` keeps an
empty value with a comment; CI writes `.env` once with a single `cat > .env <<'EOF'` block; document
the precedence rule in `.env.example`.

**Acceptance:** `grep -c '^JWT_KEYS=' .env` in the CI job prints `1`.

### P2-3 🟡 Two checks cannot run in this environment

- **Postgres acceptance** (`bun run test:postgres`, `postgres-upgrade-acceptance.mjs`): the local
  service rejects `postgres/postgres` with `28P01` (different credential). Required command:

  ```bash
  OKCMS_ACCEPTANCE_DATABASE_URL=postgresql://USER:PASS@HOST:5432/DB bun run test:postgres
  node packages/database/scripts/postgres-upgrade-acceptance.mjs   # run with node, not bun (AGENTS §8)
  ```

- **CSP/theme preview**: no Chrome/Chromium installed, so the visual result of the CSP and preview
  fixes is unverified here. `npx playwright install chromium` locally, or rely on the CI E2E job once
  P0-2 is fixed (which currently would not fail anyway).

- **Registry reads:** `npm view` served stale metadata during this audit; use
  `curl -fsSL https://registry.npmjs.org/<pkg>/<version>` or `npm view --prefer-online` when a version
  matters.

### P2-4 🟡 Tracked theme artifacts are intentional

`themes/default/dist/.versions/**` is tracked by a deliberate `.gitignore` exception (theme version
bookkeeping). Do not "clean" it; note the reason next to the exception so a future cleanup does not
remove it.

---

## 13. Execution phases (audit register)

Phases are independent of Part I's Phases 1–6 except where noted. Each phase ends with a concrete,
observable result — no phase is "done" because a file was edited.

### Phase A — make the P0 gates real (do first; without it every other check is theatre)

Order inside the phase matters: A1 before A3, because A3's self-test needs real credentials.

1. **A1 — cryptographic `JWT_KEYS` validation** (P0-1): implement `createPrivateKey`/`createPublicKey`
   + sign/verify probe, add the five negative tests and one positive test, then replace the fabricated
   CI value with a real pair.
2. **A2 — remove CI masks** (P0-2): delete `|| echo`/`|| true` (keep the `kill` cleanup), add log
   capture + artifact upload on failure, make `theme:build` fatal.
3. **A3 — fail-closed changelog gate** (P0-3): resolve `origin/${GITHUB_BASE_REF}`, exit 1 when the base
   cannot be resolved, include `apps/*` via `package.json` names, log the number of packages checked.
4. **A4 — prove A2/A3 with a red PR:** on `test/ci-negative`, break one assertion and remove one
   changeset; CI must fail on both jobs. Close the PR afterwards.

**Exit criteria.** A PR with a missing changeset is red; a PR with a broken E2E is red; a fabricated
`JWT_KEYS` is rejected by `isJwtKeysConfigured` and by `okcms doctor`.

### Phase B — release automation integrity (P1)

1. **B1 —** Part I Phases 1–3 (`RELEASE_PR_TOKEN`, creation guards, publish-on-merge guard).
2. **B2 —** `publish.yml`: exact-version verification with retries and `exit 1` (P1-2).
3. **B3 —** single Bun pin + `scripts/check-toolchain.mjs` in `audit:contracts` (P1-3).
4. **B4 —** real `migrationCount` in `check-provider-matrix.mjs` (P1-4).
5. **B5 —** deploy/doctor preflight for public URLs + shared JWT validation (P1-5).

**Exit criteria.** A skipped publish exits non-zero; toolchain guard catches a deliberate mismatch;
provider matrix prints the true count; `okcms deploy` refuses a relative `PUBLIC_WEB_URL` in production.

### Phase C — noise and verification hygiene (P2)

1. `.oxlintignore` globs + `--deny-warnings` for source trees (P2-1).
2. Single `.env` writer in CI + precedence note in `.env.example` (P2-2).
3. Document the Postgres acceptance command and the browser step in `AGENTS.md`/README (P2-3).
4. Comment the theme `.versions` exception (P2-4).

**Exit criteria.** `bun run lint` shows 0 warnings from `src` trees; CI `.env` has one `JWT_KEYS`;
acceptance commands are copy-pasteable from the docs.

### Phase D — regression coverage added in the same PRs

| Test | Covers |
|---|---|
| `packages/config/src/index.test.ts` (extend) | P0-1: garbage/truncated/mismatched/1024-bit keys rejected; 2048 accepted |
| `apps/api/src/index.boot.test.ts` (new or extend) | P0-1: production boot exits on invalid keys |
| red-PR procedure (§13 A4) | P0-2, P0-3: the gates actually fail |
| `scripts/check-changelog-and-changeset.test.mjs` | P0-3: unresolvable base → exit 1; `apps/*` detected |
| publish workflow dry-run on a skipped version | P1-2: non-zero exit |
| `scripts/check-toolchain.mjs --self-test` | P1-3: mismatch detected |

### Phase E — release of the fixes

1. Changesets: `packages/config` (patch, JWT), `packages/cli` (patch, deploy/doctor), `apps/admin` if
   Part I touched it, `packages/validation` (patch — `CMS_VERSION` changes with every product bump),
   plus any other changed package.
2. `bun run version-packages`; bump the root version to the next free one
   (`packages/cli/CHANGELOG.md` top + §2.11); `bun run sync-version --write`; `bun run sync-version`.
3. Confirm `packages/validation/package.json` > `npm view @oktis-works/validation version`.
4. Run the full `AGENTS.md` §16 sequence **three times** (including the two Postgres checks with a
   real `OKCMS_ACCEPTANCE_DATABASE_URL`), then build/typecheck/lint.
5. Commit, push the release branch, open/merge the PR, and confirm after publish:
   `npm view @oktis-works/validation version` and that `dist/compatibility.js` exports
   `CMS_VERSION` equal to the product version.

---

## 14. Consolidated checklist

### P0 — must be closed before the next release
- [ ] P0-1 `parseJwtKeys` parses DER and proves the pair (sign/verify), 5 negative tests green
- [ ] P0-1 CI uses a cryptographically valid `JWT_KEYS`; `okcms doctor` rejects the fabricated one
- [ ] P0-2 `|| echo` / non-cleanup `|| true` removed from the E2E job; logs uploaded on failure
- [ ] P0-2 red-PR proof: broken E2E turns CI red
- [ ] P0-3 changelog gate resolves `origin/${GITHUB_BASE_REF}`, fails closed, detects `apps/*`
- [ ] P0-3 red-PR proof: missing changeset turns CI red

### P1
- [ ] P1-1 Part I Phases 1–3 applied (token, creation guard, publish guard)
- [ ] P1-2 publish verification exits non-zero on a skipped/mismatched version
- [ ] P1-3 one Bun version everywhere + `check-toolchain` in `audit:contracts`
- [ ] P1-4 `migrationCount` reflects real migrations
- [ ] P1-5 deploy/doctor require absolute public URLs in production

### P2
- [ ] P2-1 `.oxlintignore` globs; `src` warning budget enforced
- [ ] P2-2 single `.env` writer in CI; precedence documented
- [ ] P2-3 Postgres/browser verification commands documented and executed once
- [ ] P2-4 theme `.versions` exception documented

### Explicitly not verified in this audit
- [ ] Postgres acceptance suite (local credential mismatch, `28P01`)
- [ ] CSP / theme preview in a real browser (no Chrome installed)
- [ ] Org-level Actions policy behind `action_required`
- [ ] Existence of the `RELEASE_PR_TOKEN` secret
