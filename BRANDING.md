<!--
  SPDX-FileCopyrightText: 2025-2026 rezky_nightky (oxyzenQ)
  SPDX-License-Identifier: AGPL-3.0-only OR Commercial
-->

# BMI Stellar Brand Guidelines

This document defines the visual identity and communication standards for the BMI Stellar project. It ensures consistent branding across all touchpoints — from the GitHub repository to the application UI and documentation.

---

## 1. Brand Identity

**BMI Stellar** is a serious, privacy-first health metrics application built for local-first measurement and long-term tracking. The brand reflects:

- **Privacy** — local-first data, encrypted backups, zero-knowledge architecture
- **Precision** — accurate calculations (BMI, TDEE, body-fat), strict unit handling
- **Accessibility** — keyboard-visible focus, ARIA patterns, multilingual support
- **Premium Utility** — professional identity, dark-mode first, cinematic but functional UI

The brand sits at the intersection of **health technology** and **personal privacy**.

---

## 2. Name Usage

### 2.1. Correct forms

| Context                                 | Format                         |
| --------------------------------------- | ------------------------------ |
| Running text / prose                    | BMI Stellar                    |
| Titles / headings                       | BMI Stellar                    |
| Code / Repo                             | `bmi` (lowercase)              |
| Identifiers (package name, files, URLs) | `bmi-stellar` (lowercase slug) |

### 2.2. Incorrect forms

- ~~Bmi Stellar~~ (BMI should be all-caps)
- ~~BMIstellar~~ (no space)
- ~~Stellar BMI~~ (wrong order)
- ~~B.M.I. Stellar~~ (no periods)

Enforcement: `scripts/gates/check-name-case.py` scans every tracked file
and path - nothing excluded - and fails on any casing outside the legal
families (2.1). The incorrect forms above are quotable only inside
~~strikethrough~~ quoting, which is exactly how this section records
them.

---

## 3. Logo

### 3.1. Logo file

The official logo is located at [`assets/bmi-original-logo-2026.png`](assets/bmi-original-logo-2026.png) at the repository root — the same layout and naming pattern the sibling zelynic project uses (`zelynic-original-logo-2026.png`). The web-facing derivatives sized for the PWA (128, 180, 192, 216, 256, 512, 512-maskable, 1024) live in `static/assets/`; the full-resolution master is kept out of the deployed client so it does not enter the service-worker precache. Every brand image, including the master, carries a BLAKE3 digest in `assets/signature.b3sum` enforced by the signature-assets gate.

### 3.2. Usage rules

- **Clear space**: maintain padding equal to at least 20% of the logo height on all sides
- **Background**: designed for dark backgrounds (`#0F172A`); avoid placing on light-colored surfaces without a dark container
- **Aspect ratio**: always preserve the original aspect ratio — do not stretch or distort

---

## 4. Color Palette

The BMI Stellar palette is a professional, dark-themed system with vibrant accents.

### 4.1. Primary colors

| Role           | Color     | Hex       | Usage                   |
| -------------- | --------- | --------- | ----------------------- |
| Background     | Slate 950 | `#020617` | Main app background     |
| Surface        | Slate 900 | `#0F172A` | Cards, modals, sections |
| Text Primary   | White     | `#FFFFFF` | Headings, primary text  |
| Text Secondary | Slate 400 | `#94A3B8` | Subtext, labels         |

### 4.2. Accent colors

| Role             | Color      | Hex       | Usage                              |
| ---------------- | ---------- | --------- | ---------------------------------- |
| Primary Accent   | Indigo 500 | `#6366F1` | Buttons, links, primary highlights |
| Secondary Accent | Violet 500 | `#8B5CF6` | Secondary highlights, gauges       |

> The accent hex values are the actual values used in `src/styles/tokens.css` (decomposed as `rgba(99,102,241,…)` for indigo and `rgba(139,92,246,…)` for violet). Tailwind's `Indigo 600` / `Violet 600` were referenced in older revisions but are not the values the cascade resolves to — use the hex values above for any external asset.

---

## 5. Typography

### 5.1. Primary fonts

- **Body/Headings**: `Inter` (Variable)
- **Data/Code**: `JetBrains Mono` (Variable)

---

## 6. Tone of Voice

BMI Stellar's communication should be technically precise, respectful of privacy, and professional.

- **Direct and technical** — describe metrics accurately.
- **Privacy-focused** — emphasize local-first and encryption.
- **Helpful, not medical** — provide guidance while maintaining the boundary of a software tool, not a doctor.

---

## 7. Third-party Usage

External projects or articles referencing BMI Stellar should:

- Use the correct project name: BMI Stellar
- Link to the official repository: <https://github.com/oxyzenQ/bmi>
- Use the official logo without modification

---

## 8. Master identity governance (LTS, frozen)

The owner's Master Logo & Asset Governance applies to this repository with
the standard **immutable master · production-peak · LTS**:

- **Immutability.** The selected master at
  [`assets/bmi-original-logo-2026.png`](assets/bmi-original-logo-2026.png)
  is permanently frozen for the lifetime of the project — no redesign,
  regeneration, replacement, or reinterpretation. Only technically
  necessary asset conversions are permitted, and every exported asset must
  preserve the original visual identity. Implementation changes; identity
  never changes.
- **Platform adaptation.** The web/PWA surface ships the eight signed
  derivatives in `static/assets/` (section 3.1); no decorative branding
  enters runtime or data-path code.
- **Archival continuity.** Superseded artwork is preserved byte-exact,
  never destroyed, with original filenames kept: bmi implements the
  governance archive and provenance policies as the consolidated
  [`IP-EVIDENCE/`](IP-EVIDENCE/timeline.md) trail (00-original-master,
  01-design-iterations, 02-selected-master, 03-human-design-contributions,
  04-prompts-and-decisions, 05-source-files, `timeline.md`, `manifests/`
  with its three hash lanes) instead of duplicating the same bytes in a
  second archive tree. Only the officially selected master stays in the
  active master directory (`assets/`).
- **Provenance — time is proof.** The evidence trail records the lineage
  and every decision with verified digests; integrity is locked by three
  hash lanes under `IP-EVIDENCE/manifests/` (BLAKE3, SHA-512,
  SHAKE256-512 — the owner's Evidence Hash Standard, with SHA-256 kept
  only as an optional compatibility digest): re-verify from the
  repository root with `sha512sum -c IP-EVIDENCE/manifests/SHA512SUMS.txt`
  and `b3sum -c IP-EVIDENCE/manifests/BLAKE3SUMS.txt`. The
  BLAKE3 supply-chain lock on the active brand surface remains the law of
  section 3.1 (`assets/signature.b3sum`, enforced by the signature-assets
  gate).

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
