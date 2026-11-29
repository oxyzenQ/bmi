<!--
  SPDX-FileCopyrightText: 2025-2026 rezky_nightky (oxyzenQ)
  SPDX-License-Identifier: AGPL-3.0-only OR Commercial
-->

# BMI Stellar master identity timeline

The chronological evidence trail for the BMI Stellar master logo, kept per
the owner's Master Logo & Asset Governance (standard: immutable master,
production-peak, LTS). Every row cites a real commit reachable from `main`
and every digest below was recomputed from the placed files with
`sha256sum` before this document landed. This trail establishes supporting
chronology and file integrity; it does not independently guarantee the
outcome of a legal ownership dispute.

## Chronology

| Date (UTC)          | Commit      | Event                                                                                                                                                                                                                                | Artifacts (sha256)                                                                                                                                                |
| ------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-11-29 12:08:17 | `5098966`   | Owner imports the project with the square original master, the first z pick, and the rounding recipe (`assets/tools.md`, 68 px at master size)                                                                                       | original master `42cb038cb34550bf773e02792d09908e9c47bfac9bfca0b840dfb9543a86052f`; first pick `48635114785f5d87cbaa0f9e78e53739a7fd6bfdd20e163f06e684a18b4a7bd7` |
| 2026-11-29 12:34:20 | `711a4a4`   | First landing (night-z-pick): the first pick is rounded once per the recipe, overwrites the master plate, the eight PWA derivatives and the maskable tile regenerate, the BLAKE3 manifest and table refresh, the raw pick is removed | first rounded master `0938508c143e5df6a4e40e177a4f95ca5f12db14d1feb29b0b1c1470bab38a63`                                                                           |
| 2026-11-29 13:53:18 | `4163663`   | Owner replaces the pick with the truly final artwork                                                                                                                                                                                 | final raw pick `018aa234fabea53b9fcc48f69fd45fa3b0c6c91761379ca5d76d59b127b0255e`                                                                                 |
| 2026-11-29 14:02:15 | `ec5546e`   | Final landing (night-z-final): the same documented pass lands the final artwork; the eight client-shipped derivatives shed 238,441 bytes (14.01%) cumulative across both landings                                                    | selected (current) master `a1d2898c4f4674583dc8ade4c2fa966e87c518921b7068efe1769dc5726b2d0b`                                                                      |
| 2026-11-29          | night-art-1 | The Master Logo & Asset Governance lands: the master identity is declared frozen, this evidence trail and its SHA-256 manifest are committed                                                                                         | this directory                                                                                                                                                    |

## Master lineage

One identity, four states, no redesign after the selected master:

1. Original square master (`00-original-master/`) — the imported identity.
2. First z pick and its rounded landing (`01-design-iterations/night-z-pick/`) — the owner's authorized refinement, superseded.
3. Final raw pick (`05-source-files/z.png`) — the owner's final artwork, the source of the selected master.
4. Selected master (`02-selected-master/`) — the frozen active identity, live at
   `assets/bmi-original-logo-2026.png` with its eight signed PWA derivatives.

## Verification receipts (night-art-1, 2026-11-29)

- The committed BLAKE3 manifest (`assets/signature.b3sum`, 18 signed assets)
  verifies clean in both gate directions with the pinned `b3sum` 1.8.7 CLI.
- All 18 digests were recomputed with a second, independent BLAKE3
  implementation and match the bytes on disk, the manifest, and the
  `assets/signature-assets.md` table exactly (three-way match).
- Pixel probes confirm every rounded surface has fully transparent corners
  with an opaque center, and the maskable tile is fully opaque 8-bit.
- The five archived artwork files in this directory were extracted
  byte-exact from git history and their SHA-256 digests match the lineage
  recorded above. `SHA256SUMS.txt` covers this whole tree; re-verify with
  `sha256sum -c IP-EVIDENCE/SHA256SUMS.txt`.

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
