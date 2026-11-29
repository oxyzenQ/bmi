<!--
  SPDX-FileCopyrightText: 2025-2026 rezky_nightky (oxyzenQ)
  SPDX-License-Identifier: AGPL-3.0-only OR Commercial
-->

# asset signature checksums

The LTS supply-chain lock for the brand surface: every image under
`assets/`, `static/assets/`, and `static/images/` (the five demo
captures, the 1254x1254 logo master plate, the eight PWA logo
derivatives the manifest and the service worker ship, and the four web
images the client serves) carries a recorded BLAKE3 digest, so a
future swap, duplicate, or re-encoded fake of the logo is detectable
against the committed bytes. The digests were produced with
`b3sum 1.8.7` (the BLAKE3 team's canonical CLI) and cross-verified
against an independent BLAKE3 implementation before landing; the CLI
binary itself was proven against the published BLAKE3 known-answer
vectors (the empty string and `abc` digests) because the 1.8.7 release
ships no checksum asset of its own.

Verify every signed asset against the committed digests:

```bash
b3sum -c assets/signature.b3sum
```

Or regenerate the digests by hand and compare against the table:

```bash
b3sum assets/*.png static/assets/*.png static/images/*.webp | sort -k2
```

| file                                            | bytes   | blake3                                                             |
| ----------------------------------------------- | ------- | ------------------------------------------------------------------ |
| assets/bmi-original-logo-2026.png               | 1203437 | `ba271d4e9b84915a1831072d8a0b29b3e79c92020ab2dcde935990b300064517` |
| assets/demo-bmi-stellar-gauge-active.png        | 343120  | `c9b8b36e38ffd5510eb1b958b386bd005face9836bd90872e76dd041b8b15ca7` |
| assets/demo-bmi-stellar-gauge.png               | 332711  | `6084e0698478ea6489d86620c00f1955714a431591dc6f5bb023fd1e31091a57` |
| assets/demo-bmi-stellar-home-page.png           | 446416  | `6edecf7d653fdf7ee4997cffb89e2e732aa3fee82b053a4e74b84c4e29344c83` |
| assets/demo-bmi-stellar-results.png             | 544441  | `bd736e28cc44f33a6fe25baf2a5a3589ae91f356b29791e13ab1fdf44a6a2685` |
| assets/demo-bmi-stellar-snapshot.png            | 346415  | `4d356ab5a3a7f9c11bcd605740f4a68c280aafe07293afc92d0e5a075c4f819f` |
| static/assets/bmi-logo-masters-1024.png         | 875871  | `1f44c76b5384b50216d0120e06301cf12b8110c78d6751ce281dbd23933b42f5` |
| static/assets/bmi-logo-masters-128.png          | 17388   | `351f732f29fd982dabd9a3d0c3d08a8d6f997ec6888927ce1bf7106e311b56f7` |
| static/assets/bmi-logo-masters-180.png          | 32726   | `11df76c8b995b7a0ff5a8f25d2a62dcefb72b8612429b14799ec6ca313a1809a` |
| static/assets/bmi-logo-masters-192.png          | 37120   | `f73af59c2c31ef63441874e8429f1ba925a4679394aefce5a884690960340863` |
| static/assets/bmi-logo-masters-216.png          | 46588   | `a80d4a2f1349ce6923941b5b04d403445b587b6b32c8ca4936319da4a771360c` |
| static/assets/bmi-logo-masters-256.png          | 64647   | `899a37c5ce36effe81db62b77cb04b33e9fd1acec442298cec7aedb7bfe6ef06` |
| static/assets/bmi-logo-masters-512-maskable.png | 136562  | `58c5c8a68392b9e2b32d7d003af6344871c295674c53acba1611f9563a968a62` |
| static/assets/bmi-logo-masters-512.png          | 252687  | `48839d86128a0ce46fa20d728c167d6b5c1b9067d2dfbe1c4524ab48b476e16e` |
| static/images/blackhole.webp                    | 153758  | `c51255529083bea7237fa118c0e312ad2d999ae4c0f593d00c698ade8b031282` |
| static/images/oxyzenq-lite.webp                 | 59084   | `b042d738542bfd8f50bbbe848ccb41bd1a8aa9971ecce12de0b6fb86b54ecf37` |
| static/images/spaceshipx.webp                   | 125202  | `04581864cc1dc5d5d14e921d49eafcef29353024616c36b100996de9adf9bea9` |
| static/images/telescopic-cosmic.webp            | 234142  | `4fefb2c5c0d370f76e64e66aaa4d91eb015e0ae7697c68e8597553b81c0ee5ac` |

The scope is the whole brand surface, not only the root `assets/`
directory: the web-facing PWA derivatives live in `static/assets/` and
the shipped web images live in `static/images/`, and a substituted icon
or background ships to every installed client exactly like a
substituted demo capture would. The master plate itself lives at the
repository root, `assets/bmi-original-logo-2026.png`, beside its
signature manifest — the same layout and naming pattern the sibling
zelynic project uses (`zelynic-original-logo-2026.png`) — kept out of
the deployed client on purpose because the service worker precaches
`static/` only (see BRANDING 3.1).

When an asset legitimately changes, refresh the matching row and the
matching `signature.b3sum` line in the same commit that replaces the
file. `scripts/gates/check-signature-assets.sh` enforces both
directions in the gate-keepers lane: a modified or unlisted image
fails the gate, and so does a listed file that vanished.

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
