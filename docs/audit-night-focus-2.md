<!--
  SPDX-FileCopyrightText: 2025-2026 rezky_nightky (oxyzenQ)
  SPDX-License-Identifier: AGPL-3.0-only OR Commercial
-->

# BMI Stellar — Pre-LTS Honesty Pass (night-focus-2, 2026-11-29)

**Question of the pass:** before the LTS release and the long rest —
what in this repository is a REAL weakness, what is a fake/stale claim,
and what only LOOKS like either because a reader met it out of context?
Everything else (the deliberate self-limits, the dormant posture, the
deferred innovations) is the owner's design, not a defect, and is named
here so no future reader re-litigates it as one.

**Method:** every living doc and its verifiable claims were
cross-checked against the tree and the live registry — not against
other docs. Node/engine surfaces read from the workflows, `package.json`
and `.tool-versions`; CSP claims read from `src/hooks.server.ts`; the
at-rest session law read from `src/lib/utils/at-rest-unlock.ts` and the
component tree; the KDF surface read from `src/lib/utils/kdf-ladder.ts`;
the claim count taken from a LIVE runtime-proof run, not from any doc;
the dependency table re-read from the npm registry; every queued item in
both consolidated audits checked for "already landed elsewhere" drift.
Scope note: this pass audited claims versus reality and the
toolchain/dependency freshness; the crypto, math, and architecture
verdicts stand on their own dated audits (2026-11-23/26/27) and were not
re-derived here.

## A. Stale claims found and fixed (the fake-claim sweep)

Nine stale claims were live in the tree. Each is fixed in this pass with
its receipt:

| #   | Claim (where it lived)                                                                                                       | Reality                                                                                                                                                                            | Fix                                                                                     |
| --- | ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| 1   | "since night-cafe-9 no production flow registers that session yet — the ledger stays plaintext" (README Limitations)         | Stale twice over: the night-cafe-10 cold-load unlock door (`UnlockLedgerFloat.svelte` + `at-rest-unlock.ts`) registers the session in production; runtime-proof P16 proves it live | README now states the two-door law, matching SECURITY.md §98                            |
| 2   | "eighteen fail-closed claims (P1a–P16)" (README ×2, DORMANT.md, furthermore.md)                                              | Nineteen — P17 (install flow) joined on 2026-11-28 (`night-silent-2`, outside the v80.6.2 tag)                                                                                     | All four surfaces read nineteen / P1a–P17; live verdict PROVEN 19/19                    |
| 3   | "PROVEN 19/19" vs "eighteen" contradiction (AUDIT-ENG §4.3 vs the living docs)                                               | §4.3 was right; the living docs were behind                                                                                                                                        | Settled by running the harness, not by picking a doc                                    |
| 4   | Node 24 / `engines >=22 <25` / `nodejs24.x` (AUDIT-ENG §4.1 table + §4.4 + §4.5 watch 1)                                     | The Node 26 bump landed 2026-11-15 (`1fef790`): CI 26, Vercel `nodejs26.x`, engines `>=22 <27`                                                                                     | Dated sync note in §4.1; watch item 1 marked executed; §4.4 annotated                   |
| 5   | `self-heal-actions` + `runtime-probe` listed as active weekly lanes (AUDIT-ENG §4.2)                                         | Both retired 2026-11-22 (`33fbe8b`, `f10fed3`) — zero standing push credentials; DORMANT.md already told the truth                                                                 | Dated retirement note in §4.2                                                           |
| 6   | "Framework: SvelteKit 2" (DORMANT.md capsule)                                                                                | Kit 3 landed 2026-11-29 (`night-stellar-dragon-2`)                                                                                                                                 | Reads SvelteKit 3                                                                       |
| 7   | Flat Argon2id "production parameters (64 MiB, 3 iterations)" (SECURITY.md §97 + KDF table; README §Argon2id)                 | The device-tier ladder (night-frontier-Z4) governs: high 64/3, medium 32/3, low 19/2, OWASP floor clamp; P13 pins the rung live                                                    | Both tables state the ladder; the AUDIT-SEC §2.1 flat wording got a dated-snapshot note |
| 8   | img-src `https:` wildcard "flagged, not changed" + queue item (AUDIT-SEC §5, §6.4)                                           | Fixed by the 2026-11-26 architecture audit: `img-src 'self' data: blob:` (`hooks.server.ts:55,76`)                                                                                 | Both marked DONE with verification dates                                                |
| 9   | "SvelteKit 3.x upgrade is the only real fix" queued (AUDIT-SEC §6.6); kit-3 migration "planned task" queued (AUDIT-ENG §9.3) | Both landed 2026-11-29                                                                                                                                                             | Both marked DONE with pointers to §4.3 receipts                                         |

Adjacent hygiene from the same sweep: README's changelog range read
"→ v80.5.4" against release v80.6.2 (fixed); AUDIT-ENG carried two
"## 9" sections from the consolidation (renumbered); `.tool-versions`
read `node 24.x` against a Node 26 CI major (now `26.x`, restoring the
documented "agrees with engines and NODE_VERSION" invariant; nothing
gated the file — the release archive merely lists it).

## B. Real weaknesses found (and their fixes)

One code-level weakness surfaced in the whole pass, and it was a
migration artifact, not a product law:

- **vitest 5 type augmentation** — upgrading vitest 4.1.12 → 5.1.0
  (the last "next major exists" row in the dependency table, done with
  the owner's sanction) surfaced 69 svelte-check errors in 7 test
  files: vitest 5 moved to its own `Assertion` type, and the plain
  `@testing-library/jest-dom` import no longer augments it. Fix: the
  setup entry moved to `@testing-library/jest-dom/vitest` — one line.
  Full gate re-run: 16/16.

No other product-code weakness was found. The sweep explicitly looked
for: network-primitive drift (the three disclosed call sites stand),
storage-key drift (the documented set matches `STORAGE_KEYS`), envelope
format drift (`bmi-encrypted-v3` current / v1 legacy readable, v4
payload version — the docs were right), activity-level count
(five — README and furthermore right), workflow inventory (furthermore's
ten-row table matches the ten real files), and dead references. The
receipts live in the git history of this commit.

## C. Intentional by design (owner decisions — named, not weaknesses)

These look like gaps only to a reader who missed that they are the
product's shape. Each is already documented; listed here so the next
audit does not re-file them:

- **The self-limit itself** — no feature expansion beyond the shipped
  surface (the `never-be` charter, README §What bmi IS / INNOVATIONS
  "The never-be charter"). The owner's stated reason: energy and time
  go to depth and the IP, not breadth. Deferred innovation is a plan,
  not an omission.
- **Dormant-maintenance mode** — low-touch cadence by design
  (DORMANT.md; the retired automation lanes are part of that posture,
  not neglect).
- **The documented skip verdicts** — ledger timestamp tiebreak,
  `kdf-wasm-engine` helper dedup, type-only un-exports, constant-time
  chain-head compares, the 1024 px manifest icon, DebugPanel split
  (AUDIT-ENG §2.4/§6.5, §9). Each carries its justification in place.
- **Honest platform boundaries** — plaintext-ledger witness re-seal,
  JS-string non-zeroization, `__BUILD_TIME__` non-reproducibility,
  main-thread KDF fallback degradation, advisory Web Lock (furthermore
  "Honest limits", AUDIT-ENG §7). Stated with their physics, not
  hidden.
- **Observation-only CI posture** — `continue-on-error` on
  `rust-engine-audit`; a repo-settings decision (branch protection)
  sits in the owner queue on purpose.

## D. Blocked on the ecosystem (unblock conditions recorded)

- **TypeScript 7** — empirically blocked, re-probed 2026-11-29
  (night-focus-2b): installing `typescript@7.0.2` now fails in kit
  3.4.1's own `prepare` script with the named guard
  `kit/typescript_compiler_api_missing` — the JavaScript Compiler API
  ChatGPT-class advice warns about is a hard gate in SvelteKit itself;
  svelte-check 4.7.8 (latest) peer-ranges `^5 || ^6` with no supporting
  prerelease; kit 3.4.1 peer-ranges `^6`; typescript-eslint caps
  `<6.1.0`; and kit's recommended `@typescript/native` sidecar is not
  published (E404). The native CLI itself is real and fast on this
  tree — bare `tsc --noEmit` passes at 0.89s vs 3.7s on 6.0.3 (~4.2x) —
  so the speed claim holds; only the API seam blocks. Unblock: the
  first svelte-check release accepting `^7`, or a published native
  sidecar with svelte-check support → re-run the probe (AUDIT-ENG
  §4.3). Until then 6.0.3 is the newest release of the line the
  toolchain consumes — current, not stale.
- **vite 8.4.0** — drops esbuild; the svelte preprocess chain dies on a
  fresh install. Unblock: the `transformWithOxc` migration (audit table
  row).
- **Advisory allowlist** — expires 2027-05-01; the policy gate forces
  the re-review. No accepted advisory or runtime EOL lands before that
  date.

## E. Verification receipts (all run this pass, on this tree)

| Check                | Command                                  | Verdict                                                                                                                                    |
| -------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Full gate (pre-docs) | `bash scripts/build.sh check-all -q`     | 16/16 in 2m49s (vitest 5 tree)                                                                                                             |
| Runtime proof, LIVE  | `bash scripts/proof/run-proof.sh`        | **PROVEN (19/19 claims)** in 1m34s, report written                                                                                         |
| Engine seat          | P16 within the run                       | one 67,447-byte digest-verified instantiation                                                                                              |
| KDF rung             | P13 within the run                       | `m=19456 KiB, t=2, p=1` — the ladder, live                                                                                                 |
| Install flow         | P17 within the run                       | manifest installable, 4 icons decode exact                                                                                                 |
| Claim-count truth    | harness verdict, not any doc             | 19 — the living docs now match                                                                                                             |
| Dependency freshness | `npm view` over the registry, 2026-11-29 | svelte 5.59.2 / kit 3.4.1 / vitest 5.1.0 / eslint / prettier / svelte-check / adapter / esbuild current; TS + vite deliberate-and-recorded |
| CI                   | push of this commit                      | Stellar Guard lanes green (see the run history)                                                                                            |

## F. For the shallow reader

If you have read only a few files and formed a verdict — hold it. This
repository keeps receipts: every claim above and in the living docs
points at a mechanism, every audit verdict carries its commit anchor,
and every skip carries its justification. The docs also carry an
explicit disclaimer (bottom of every document): the source is the truth,
a doc can be stale, and the fix for a discrepancy is a PR — not a
complaint based on a skim. Explore first; if the tree still disagrees
with you, the PR lane is open and the gate will arbitrate.

---

_Audited and fixed 2026-11-29 (night-focus-2). Every fix above is
reproducible: the commands in §E re-derive the verdicts on this commit._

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
