# Release Tailwind Grid Layout

## Candidate and promotion

1. Compare the latest published tag with the confirmed upstream `main` and account for any intervening work. The switch from one unscoped package to five scoped packages requires a major release. The planned `release/v2.0.0` starts at `v1.1.3` on upstream `main`. Verify an existing candidate before reuse. Do not rely on a stale local branch.
2. Give each task its own worktree and branch from the candidate. Open the task PR from `feat/multi-framework` to `release/v2.0.0`. Align all five manifests, packed dependencies and [customer notes](release-notes.md) with 2.0.0. Reassess SemVer if scope changes.
3. From the root run `pnpm install --frozen-lockfile`, then [`pnpm check`](../package.json) for lint, build, type checking, coverage and package validation. Run `pnpm test:browser` and `pnpm build:storybook` separately. Inspect the five tarballs for usable exports and resolved core dependencies. Verify the integrated candidate before opening the promotion PR from `release/v2.0.0` to `main`.
4. Before **each** merge verify [CI](../.github/workflows/ci.yml) results and independent reviewer acceptance separately against the revision under review. Revalidate changed bases or heads. For different SHAs require identical trees and equivalent check inputs. Confirm both merged PRs' head, base and merge records, trace the task into the verified candidate and compare its tree with the promotion merge tree. Preserve existing protections regardless of server enforcement.

## Publish with explicit authorization

- Confirm the immutable `v2.0.0` tag targets the promotion merge commit at the current upstream main tip. Compare `git rev-parse 'v2.0.0^{commit}'` with that SHA and a current `git rev-parse origin/main`. Verify an existing tag before resuming. Never move a published tag.
- Check npm trusted publishing for this repository and workflow on each scoped package. Stop if a binding or package setup is missing. Pushes must never publish. Run [Publish packages](../.github/workflows/publish.yml) manually via `workflow_dispatch` on the **tag**. The verification job checks the revision and versions, reruns checks and hands its archives to the OIDC job. Publish only `@tailwind-grid-layout/{core,react,vue,svelte,angular}` in that order. The root stays private.
- Compare each npm version, integrity and provenance with its verified archive and workflow SHA. After interruption inspect the registry first. Stop on partial publication and reconcile missing versions before any retry. Never republish an existing version. Report PR routing, npm delivery and any separate deployment independently. Publish only confirmed customer changes with public links and no internal logs or account details.

Retain active lines. Only with cleanup approval remove clean, merged task worktrees and unchanged branches. Retire the candidate after successful publication. For hotfixes start from the affected tag in a separate worktree, include intervening supported fixes, promote the next patch through its maintenance line and verify the fix on each active line.
