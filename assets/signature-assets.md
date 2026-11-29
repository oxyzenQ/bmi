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
| assets/bmi-original-logo-2026.png               | 1247204 | `153edf9d6f0177e599dc48894b6540d16661a839218d565545076f19492c0149` |
| assets/demo-bmi-stellar-gauge-active.png        | 328909  | `7b5ccec1c4c15df8cace7861584555d0cf37d70799f3f3fdc6ae1f3f8009eb24` |
| assets/demo-bmi-stellar-gauge.png               | 332711  | `d2d4b7c66652232dde530b47b3b61e96cedf80b3776c29a7692313999ab48db5` |
| assets/demo-bmi-stellar-home-page.png           | 450617  | `c504240b579c2619377f550e72585c2cf1a153703b0733acfeadd07eb6bca5f0` |
| assets/demo-bmi-stellar-results.png             | 544385  | `5d7f252adde912c8f5f3a1ecdf4d480d00923d216caecbbf9063f77367b3a5a0` |
| assets/demo-bmi-stellar-snapshot.png            | 345672  | `f0bb57ae882c4dd5079997594fd06116f98ddd78ed98932f20006e2323119df5` |
| static/assets/bmi-logo-masters-1024.png         | 917424  | `e973f7dcefcc6c5d70c5f207952eaa8f14d25aa3c1c332daf751d7e1a536b6c8` |
| static/assets/bmi-logo-masters-128.png          | 19105   | `4cc2aa64b1e938019add02a2798ddb201b5cba233e51c35511479ca7f2acdd13` |
| static/assets/bmi-logo-masters-180.png          | 36357   | `862f38d411d644aa56abd735a11c60d0bd2a20325d6f992be2fdb0a01f52accd` |
| static/assets/bmi-logo-masters-192.png          | 41036   | `b57618379a2af07351deb389b2fe0dd3c998e8e147423203ca4c26690a4baac6` |
| static/assets/bmi-logo-masters-216.png          | 51695   | `a45d96c6d1786d1935e74a0022edde146f741b2fa56c5021bfd07745b2d2212a` |
| static/assets/bmi-logo-masters-256.png          | 71731   | `8b6cefaceba064b1c80b069ef076a238155425ef44b930764fbb18b06e392894` |
| static/assets/bmi-logo-masters-512-maskable.png | 149536  | `05bd2e4a46595cfe1abd7114c15b33d65d7c122e87e46dffa0dfb197d858c68a` |
| static/assets/bmi-logo-masters-512.png          | 270573  | `eaf0c394aa8d172c0e34caddf1e911aeb37ddfde87733670932f176186364b92` |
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
