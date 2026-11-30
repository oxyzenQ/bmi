<!--
  SPDX-FileCopyrightText: 2025-2026 rezky_nightky (oxyzenQ)
  SPDX-License-Identifier: AGPL-3.0-only OR Commercial
-->

# Release Process

## How to Release

```bash
# 1. Verify everything passes
bun run verify

# 2. Update version (syncs package.json, README.md, DORMANT.md, CHANGELOG.md,
#    plus every product-family Cargo.toml and its committed Cargo.lock -
#    the family is the package.json name and its hyphenated descendants,
#    discovered dynamically wherever a manifest sits in the tree)
./scripts/dev/version-to.sh <version>   # the zelynic-style direct entry
bun run bmi-update-version <version>    # the same manager through bun
#   CHANGELOG.md gets two automatic writes: the bare vX.Y.Z line in the
#   ## [Released] ledger (newest first) and the ## [X.Y.Z] release
#   section spliced into the Released area, right after the ledger,
#   pre-filled from git history or the migrated Unreleased bullets -
#   never under ## [Unreleased], which sits at the bottom of the file
#   and starts fresh after every release. The draft states the what -
#   write the why by hand before tagging.
git add -A && git commit -m "chore: prepare for release v<major>.<minor>.<patch>"
git push origin main

# 3. Tag (signed) and push - on the heal commit, never on the bare
#    release commit:
#   The release commit (its subject starts with "release v<version>")
#   is the moment the section becomes healable: the .githooks/post-commit
#   hook (755, shebang-parity) runs the sweep and commits the heal itself
#   as "chore: the ledger backfills the release line". Tag THAT commit -
#   the release build reads CHANGELOG.md at build time, so a tag cut on
#   the bare release commit ships a UI whose newest section lacks its own
#   title line (the v80.7.1 lesson). If the hook missed, run the manual
#   block below, commit, then tag.
git tag -s v<major>.<minor>.<patch> -m "v<major>.<minor>.<patch>"
git push origin v<major>.<minor>.<patch>
```

The workflow validates the tag format (`v<major>.<minor>.<patch>`, with an optional pre-release suffix like `-night.1`) and exact version match, verifies the tag's GPG signature against the pinned release key (`git tag -v`), builds a static archive, generates a commit-based changelog, records a GitHub attestation for both archives in the public transparency log, and publishes the GitHub Release with source + build artifacts.

### 3.5 The release line and the tag order (the one-release-late gap)

The splice writes the section before the release commit exists, so every
fresh section is born without its own release line - the one-release-late
gap (ba942cf patched it by hand once and it bit again on the very next
release). The tool heals it mechanically now, at every moment it can:

```bash
# right after the release commit, BEFORE tagging (the machine's own
# step - the post-commit hook runs this same sweep and commits the
# heal itself; the manual block is the fallback for a missed hook):
./scripts/dev/version-to.sh --release-line      # or --release-line --dry-run to preview
git add CHANGELOG.md
git commit -m "chore: the ledger backfills the release line"
git push origin main
# ...then tag the heal commit (see step 3 above) and push the tag.
```

- The sweep scans every reachable release commit (subject
  `release v<semver>`, boundary-hardened so `v80.5.2-night.1` can never
  claim the stable `80.5.2`) and heals each version's section: the
  release line - the commit's own subject verbatim and its short SHA,
  in the exact shape the splice writes - rides above the first bullet.
  A section already recording its own commit's SHA is left alone (the
  idempotency check is per section; a SHA in a sibling section does not
  satisfy this one), and a section carrying a release line attributed
  to a DIFFERENT release commit is corrected in place (the loose
  prefix match of the early heal recorded v80.5.2-night.1's line inside
  `## [80.5.2]`). Every failure path warns and writes nothing.
- Every bump runs the same sweep defensively before the ledger work, so
  a missed post-release step self-heals on the next bump.
- The `chore: the ledger backfills the release line` subject is on the
  autofill's skip list - the bookkeeping never reports itself as a
  bullet.
- `.githooks/post-commit` runs the same sweep the moment a
  `release v*` commit lands. The hook file carries the executable bit
  (100755, the shebang-parity law) - git silently ignores a
  non-executable hook, which is exactly how five sections lost their
  lines while the hook sat at 100644.
- `audit:release-ledger` (scripts/gates/check-release-ledger.ts,
  wired into `check-all`) is the fail-closed seat: for every reachable
  release commit, the section carrying that version must record that
  commit's digest, read through the UI's own extractor. It fails with
  the heal command the day the hook misses again.
- Amending the release commit after the heal moves its SHA: re-run the
  sweep - the mis-attribution correction replaces the stale line with
  the new commit's in place.

## Artifacts

| File                           | Contents                              |
| ------------------------------ | ------------------------------------- |
| `bmi-stellar-source-{tag}.zip` | Full source, rebuild from scratch     |
| `bmi-stellar-build-{tag}.zip`  | Pre-built static output, deploy ready |
| `*.sha512sum`                  | Integrity checksums (SHA-512)         |
| `*.b3sum`                      | Integrity checksums (BLAKE3)          |
| `*.shake256`                   | Integrity checksums (SHAKE256)        |

The source archive is a self-verifying tree: it ships the config
dotfiles (`.prettierrc`, `.prettierignore`, `.gitignore`,
`.codespellrc`, `.npmrc`, `.tool-versions`, `.yamllint`), the
`.githooks/` tree, and the license-law documents (`BRANDING.md`,
`DORMANT.md`, `RULES.md`, `NOTICE`, `TRADEMARK.md`), so `./verify.sh`
passes inside the extracted zip — no git clone required. The
packaging step hard-fails if any expected file is missing from the
checkout, and a post-zip manifest gate reads the finished archive
back and requires `package.json` and the verify-critical dotfiles at
the archive root (the night-netrunner-1 fix for the v80.5.1 zip that
failed `format:check` with 202 warnings as shipped).

## Tag Format

`v<major>.<minor>.<patch>` — must match `package.json` exactly.

A suffix (`v<major>.<minor>.<patch>-<suffix>`, e.g. `v80.0.0-night.1`) publishes a pre-release: GitHub flags the release with the Pre-release badge and it is never marked "latest", while stable release notes span from the nearest previous stable tag. The suffix is free-form (`beta.1`, `rc.2`, `night.7`) — the tag shape is the channel, no whitelist to maintain.

## Rollback

Fix forward on `main`. If a hotfix is needed, create a new release tag rather than moving an existing published tag.

<!-- BMI-DISCLAIMER -->
<!--
  Documentation Disclaimer — read before relying on any data point.

  This document may contain stale data, hardcoded counts, or outdated
  file paths and symbol names. Maintainers update source code but may
  forget to sync every doc — perfect sync across every .md file is a
  known maintenance burden with diminishing returns.

  Source code (`src/**/*.ts`, `src/**/*.svelte`) is the single source
  of truth. Always cross-check against the actual source files before
  relying on any specific number (test count, record bound, key
  length), file path, function name, or config key.

  If you find a discrepancy, please open a PR — the doc is wrong, not
  the source.
-->
