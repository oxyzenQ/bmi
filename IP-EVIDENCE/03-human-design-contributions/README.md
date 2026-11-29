<!--
  SPDX-FileCopyrightText: 2025-2026 rezky_nightky (oxyzenQ)
  SPDX-License-Identifier: AGPL-3.0-only OR Commercial
-->

# Human design contributions

Attribution record for the BMI Stellar master identity, kept per the
owner's Master Logo & Asset Governance (provenance, section 5).

## Authored by the owner (rezky_nightky / oxyzenQ)

- **The artwork itself.** The z pick and the truly final z pick are the
  owner's own artwork, supplied as `assets/z.png` at commits `5098966` and
  `4163663`. No agent-generated or third-party imagery entered the master
  lineage at any point.
- **The production recipe.** The rounding pass (68 px corner radius at the
  1254x1254 master size), the derivative pipeline, and the maskable tile
  rules are the owner's hand-written notes in `assets/tools.md`, written
  so the next asset pass does not re-derive them.
- **The governance standard.** The Master Logo & Asset Governance
  (immutable master, production-peak, LTS; archive policy; provenance
  policy) is the owner's declaration and is implemented by this trail.
- **Every identity decision.** The selection, the replacement of the first
  pick, the landing orders, and the freeze of the selected master are the
  owner's decisions, recorded in `04-prompts-and-decisions/decisions.md`.

## Performed by the agent (night-z-pick, night-z-final, night-art-1)

Strictly mechanical work under the owner's orders, with no creative
authority: executing the documented ImageMagick recipes, regenerating the
eight PWA derivatives and the maskable tile from the rounded master,
refreshing the BLAKE3 manifest and the signature-assets table in the same
commit as the bytes, running the verification batteries, and moving the
maskable background sample point to `p{127,2}` because the pre-rounded
plate made the documented point transparent (an adaptation recorded in
`assets/tools.md`, not a design change).

## Integrity

The evidence files in this tree were extracted byte-exact from git
history and are covered by `SHA256SUMS.txt` at the trail root. The
selected master stays frozen; any future change to
`assets/bmi-original-logo-2026.png` would be a governance violation
detectable against this record.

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
