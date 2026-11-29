<!--
  SPDX-FileCopyrightText: 2025-2026 rezky_nightky (oxyzenQ)
  SPDX-License-Identifier: AGPL-3.0-only OR Commercial
-->

# Design and landing decisions

The decision log for the BMI Stellar master logo, recorded per the owner's
Master Logo & Asset Governance. Every entry cites the commit (or the
commit-to-be) that carries it; nothing here is invented after the fact.

- **D1 — the z artwork is picked and the recipe is written.** The owner
  imports the project with the square original master and the first z pick,
  and documents the rounding pass by hand in `assets/tools.md`: cut the
  rounded alpha mask once at the 1254x1254 master size with a 68 px corner
  radius, resize the derivatives afterwards, keep the maskable tile fully
  opaque and square-cornered with a `-depth 8` encode. Commit `5098966`.
- **D2 — the first landing order.** The owner orders the raw pick rounded,
  its output to overwrite the master plate (never delete the master), the
  digests refreshed in the same commit, and the raw pick deleted so no
  residue remains. Executed as night-z-pick (`711a4a4`). One documented
  adaptation was required: because the landing makes the master plate
  pre-rounded, the maskable background sample point moves from `p{2,2}`
  (now transparent alpha) to `p{127,2}` (opaque, just outside the corner
  cut) — recorded in `assets/tools.md` in the same commit.
- **D3 — the artwork is replaced.** The owner declares the first pick
  superseded and pushes the truly final artwork over `assets/z.png`.
  Commit `4163663`.
- **D4 — the final landing.** The same documented pass lands the final
  artwork as night-z-final (`ec5546e`). The landing notes record, for
  honesty, that a sandbox restore had briefly re-materialized every
  tracked file as mode 755 and the committed permission surface was
  restored from the git index inside the same change; file modes stay
  644 (files) and 755 (folders and executables) per the owner's rules.
- **D5 — the governance is adopted.** The owner adopts the Master Logo &
  Asset Governance (immutable master, production-peak, LTS): no redesign,
  regeneration, replacement, or reinterpretation of the selected master
  for the lifetime of the project; superseded artwork is preserved, not
  destroyed; provenance is maintained as a verifiable trail. This
  directory is that trail, and the selected master is declared frozen as
  of night-art-1 (this commit).

## Where the raw prompts live

The creative instructions that drove D1-D5 are the owner's repository
records themselves: the commit messages, the owner-written recipes in
`assets/tools.md`, and the signed commit trail on the remote. The live
agent chat is intentionally not part of the repository evidence; every
durable decision it produced is captured above with its commit.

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
