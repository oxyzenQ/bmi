<!--
  SPDX-FileCopyrightText: 2025-2026 rezky_nightky (oxyzenQ)
  SPDX-License-Identifier: AGPL-3.0-only OR Commercial
-->

# BMI Stellar — Internal Security Audit: Malware, Spyware, Ransomware (December 2026)

**Audit date:** 2026-12-01
**Audited tree:** `main` at `41759f5` (2026-11-30, "update CHANGELOG.md"), shallow clone,
full working tree (~370 tracked files, ~114k text LOC, 15 MB incl. assets).
**Auditor:** the owner's internal agent session (night-internal-audit-1), working from the
complete file list, not from a sample. This is an internal audit written for the project
itself: the goal is long-term trust documentation that any future reader — user, buyer,
auditor, or AI agent — can re-verify command by command.
**Question asked:** does this repository contain malware, spyware, ransomware, trackers,
data exfiltration, or any other code whose purpose is harmful to the person running it?

---

## 0. Verdict

**No. The working tree contains no malware, spyware, ransomware, credential theft,
cryptojacking, or hidden data-exfiltration channel.** The complete outbound network
surface of the shipped application is four channels, all enumerated in section 1 —
two of them are same-origin caching, one is an unauthenticated GitHub update check,
and the last is the already-documented Vercel page-view telemetry that loads only on
the owner's hosted demo. Every finding below carries a file-level anchor so the
verdict can be re-derived without trusting this document.

What this audit is not: it does not re-derive git history deeper than the audited
commit, it does not re-audit the ~420 resolved packages in `bun.lock` against live
advisory databases (that lane is automated every Sunday by
`.github/workflows/security-audit.yml` plus the AXP1-ZnQ verdict workflow), and it
cannot speak for the future behavior of the two third-party hosts the app contacts
(GitHub, Vercel) — that is the documented trust boundary in `SECURITY.md`, not a
finding of this audit.

---

## 1. The complete egress inventory

A full scan of `src/`, `static/`, `vite.config.ts`, `vercel.json`, and
`src/app.html` for `fetch(`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`,
`EventSource`, `new Image(`, and hardcoded `https://` endpoints. Every hit was
read in context. The complete list of network channels in the shipped app:

| #   | Channel                           | Destination                                                                                                                                         | Trigger                                                                                    | Payload                                                                                  |
| --- | --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| 1   | Service-worker shell caching      | same-origin only (`src/service-worker/index.ts:55,158,337`)                                                                                         | app install/refresh                                                                        | none — app shell bytes                                                                   |
| 2   | Update check                      | `raw.githubusercontent.com/oxyzenQ/bmi/main/package.json` and `api.github.com/repos/oxyzenQ/bmi/commits/main` (`src/lib/stores/pwa-update.ts:9-10`) | at most once per 12 h automatic, or the manual About check                                 | none — unauthenticated GETs, no body, no cookies                                         |
| 3   | Vercel Analytics + Speed Insights | Vercel (`src/routes/+layout.svelte:155-163`)                                                                                                        | production builds where `process.env.VERCEL === '1'` only (define at `vite.config.ts:158`) | aggregate page views / vitals — never health values (ban documented at `SECURITY.md:81`) |
| 4   | Vercel preview toolbar            | `vercel.live`, `pusher.com` websocket (`src/hooks.server.ts:13-23`)                                                                                 | non-production Vercel preview hosts only (`allowVercelToolbar` gate)                       | none — preview tooling                                                                   |

Not one of these carries BMI values, history records, passphrases, keys, or backup
payloads. Channels 2-4 are already disclosed in `README.md` (limitations and the
privacy row of the comparison table) and in `SECURITY.md`; nothing in this sweep
found an endpoint the docs do not name. A self-hosted build (AGPL deployment,
`VERCEL` unset) ships channels 1-2 only.

---

## 2. Ransomware question — why the encryption is not ransomware

The app embeds AES-256-GCM + Argon2id encryption of local storage. An auditor
skimming files could mistake that for locker behavior; the source says otherwise:

- **Consent-gated doors only.** An at-rest encryption session registers through
  exactly two explicit user actions — `enableEncryption(passphrase)` and
  `unlockAtRestSessionIfVerified()` (`src/lib/utils/crypto.ts:307,415`,
  `src/lib/utils/at-rest.ts:110-145`). A bare passphrase verification, a file
  decrypt, or a dismissal never registers one; there is no auto-encrypt path, no
  boot-time encryption sweep, no timer that encrypts unattended.
- **The user holds the key and can always read the data back.** The passphrase
  verifier, export, import, and the unlock ledger all exist so the owner of the
  device decrypts their own history; there is no kill switch that destroys the
  passphrase path.
- **No extortion surface.** No ransom note, no contact string, no countdown, no
  payment address anywhere in `src/`, the locales, or the static assets
  (section 5 covers the full payment-address sweep).
- **The purge guard.** A locked session can never overwrite already-sealed data —
  the opposite of a locker: the design protects the user's data from accidental
  destruction.

Verdict: the crypto stack is a privacy feature with consent semantics, documented
as such in `README.md` (at-rest paragraph) and `SECURITY.md`. Not ransomware.

---

## 3. Malware execution primitives — negative results

Swept across `src/` (app + tests), `scripts/`, `engine/`, and workflow YAML:

- `eval(`, `new Function`, `setTimeout("...")`, `document.write`, remote
  `innerHTML`/`{@html}` sources — none. The eleven `{@html}` uses
  (`src/lib/components/sections/AboutSection.svelte`) render only keys from the
  four bundled i18n locale dictionaries (`src/lib/i18n/locales/`), static
  first-party strings shipped in the same artifact. No remote HTML ever enters.
- WebAssembly: the single embedded artifact is built from the repo's own Rust
  crate and provenance-verified (section 5); `wasm-unsafe-eval` in the CSP gates
  exactly that artifact (`src/hooks.server.ts`, both branches' comments).
- Cryptojacking/miners (`coinhive`, `cryptonight`, `stratum`, `wss://` miners) —
  none. The only `wss://` literal in the tree is the Vercel toolbar's pusher
  websocket, preview-only (channel 4).
- Workers (`kdf.worker.ts`, `vault.worker.ts`) contain **zero** `fetch` calls —
  they compute and `postMessage` back; they cannot move data off-device.
- Service worker never imports scripts from outside the bundle and caches only
  same-origin requests (its fetch handler's code paths, `index.ts:278-345`).

---

## 4. Spyware question — capability audit against the disclosures

For spyware the question is not "does any request leave" (section 1) but "can any
capability collect health data or identify the device":

- **Permissions-Policy** closes every sensitive surface:
  `accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(),
microphone=(), payment=(), usb=()` (`src/hooks.server.ts:127`). No
  `getUserMedia`, `clipboard.readText`, `getBattery`, or geolocation call exists
  in `src/`.
- **`hardwareConcurrency` / `deviceMemory` / `connection.effectiveType`** are read
  (`src/lib/utils/animation-config.ts:128-131`, `jelly-scroll.ts`, `kdf-ladder.ts`)
  for local animation/KDF-tier tuning. They are compared, never serialized to any
  network call — the egress inventory is exhaustive, so they cannot leave.
- **Logger, dev diagnostics, DebugPanel** write to console/local state only; no
  transport primitive appears in them.
- **Share/export** are user-initiated and device-local: `share.ts` composes text
  containing only the app URL plus user-visible metrics; downloads go through
  `blob:`/object URLs to the user's own file picker. The CSP `form-action 'self'`
  and the zero-`+server.ts`-endpoint routes tree (`src/routes/`) mean there is no
  server form target anywhere — health data physically has nowhere to go.
- The app's own About privacy copy (`en.ts` `about.privacy_p1/p2`) matches the
  implementation: local storage, offline-capable, no account.

---

## 5. Supply chain, secrets, and binaries

- **Manifest hygiene** (`package.json`): 8 runtime dependencies, all first-rank
  published packages (fontsource fonts, `@noble/hashes`, `@vercel/analytics`,
  `@vercel/speed-insights`, `@zxcvbn-ts/*`, `lucide-svelte`); **no** `preinstall`
  / `postinstall` / install-time network scripts (the only lifecycle script is
  `prepare: svelte-kit sync`); no `trustedDependencies` for bun to run arbitrary
  build scripts. The committed gate `scripts/gates/check-supply-chain.ts` enforces
  exactly this posture on every CI run: no `latest`/`*`/git/file sources, no
  unpinned `bunx`/`npx`, no `curl | sh`, every `bun.lock` entry integrity-checked.
- **CI workflows**: every action is SHA-pinned with a version comment; no
  `pull_request_target` checkout of untrusted heads; tokens used are
  `GITHUB_TOKEN`/`MAINTENANCE_PAT` for repo writes only; external downloads are
  pinned-version Chrome-for-Testing from `storage.googleapis.com` and cargo-deny
  from the EmbarkStudios GitHub release (both legitimate, both digest/verification
  flows, `scripts/proof/download-chrome.sh:17-29`,
  `scripts/ci/install-cargo-deny.sh:38-40`).
- **Rust engine** (`engine/argon2id`): no network crate (no reqwest/hyper/tokio in
  the manifest), no `build.rs`, no process spawn; the 16 `unsafe` blocks are the
  documented FFI pointer surface of the wasm ABI (allocation, slices, zeroize,
  key slots), each annotated with what it dereferences. The compiled artifact is
  byte-reproducible from the pinned toolchain and verified three-ways (fresh build
  digest vs recorded digest vs embedded base64) on every push
  (`scripts/ci/wasm-provenance.sh`) — a swapped binary cannot pass CI.
- **Secrets scan**: patterns for GitHub/AWS/Slack/OpenAI/Google keys and PEM blocks
  across the whole tree — the only PEM-adjacent string is the PKCS#8 parser regex
  inside the release provenance tool (`scripts/release/generate-provenance-words.py:307-311`),
  which reads a locally generated signing key at release time and stores none.
  `.npmrc` holds `engine-strict=true` only.
- **Binaries**: every `.png`/`.webp` asset string-scanned for embedded
  crypto/wallet/donation text — clean. The `repos-for-ci/apt-mirrors.txt` catalog
  is public Ubuntu archive mirrors only, used by CI to pick an apt mirror, never
  contacted by the app.
- **CI mirror scripts** (`scripts/ci/axp1znq_*.py`): probe/resolve/refresh the
  mirror catalog over HTTPS `InRelease` paths only; no writeback anywhere except
  the repo itself.

---

## 6. Re-verification commands

Anyone can re-derive the core verdict on a fresh clone:

```sh
# 1. Egress: every network primitive in the shipped app
grep -rnE "fetch\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource" src/ --include='*.ts' --include='*.svelte' | grep -v __tests__
grep -rnoE "https?://[a-zA-Z0-9._/-]+" src/ static/ vercel.json | grep -vE 'w3.org|localhost'

# 2. Execution primitives
grep -rnE "eval\(|new Function|document\.write" src/ --include='*.ts' --include='*.svelte' | grep -v __tests__

# 3. Consent-gated encryption (the two doors, no auto path)
grep -rn "enableEncryption\|unlockAtRestSessionIfVerified" src/lib/utils/crypto.ts src/lib/utils/at-rest.ts

# 4. Secrets
grep -rnoE "ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[A-Z0-9]{16}|sk-[A-Za-z0-9]{20,}" . --exclude-dir=.git

# 5. The repo's own enforcement lanes
bun run audit:supply-chain && bun run audit:deps
./scripts/ci/wasm-provenance.sh verify   # byte-identity of the embedded engine
```

---

## 7. Closing statement (honest scope)

This repository is, by its architecture, incapable of silently moving health data
off the device: there are no server endpoints, the CSP allowlists every directive,
the workers cannot fetch, and the four egress channels are enumerated above and
disclosed in the user-facing docs. The design intentionally stays simple — the
owner's stated goal is an internal-first tool with a clean, verifiable surface —
and that simplicity is what makes this audit short and re-checkable. External
readers who arrive skeptical should start from section 6: the commands take
minutes, and every claim above fails loudly if the tree ever drifts from them.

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
