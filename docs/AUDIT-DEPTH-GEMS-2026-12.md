<!--
  SPDX-FileCopyrightText: 2025-2026 rezky_nightky (oxyzenQ)
  SPDX-License-Identifier: AGPL-3.0-only OR Commercial
-->

# BMI Stellar — Depth Hardening Gems Audit (December 2026)

**Audit date:** 2026-12-01
**Audited tree:** `main` at `48751ad` (the internal security audit head), baseline
battery re-run on the same tree before any change.
**Tasks covered:** night-depth-hardening-gems-1, night-zen-lts-Z-3 (all infra),
night-zen-lts-Z-4 (the sharpest skills), and the five-category LTS cross-check
(stability, hygiene, optimization, security, LTS stability).
**Method:** line-level reads of the entire sharpest-skill stack (crypto, at-rest,
ledger, storage, history-io, backup, db, locks, workers, service worker, server
hooks), a mechanical dead-export sweep across `src/lib/utils`, adversarial-input
analysis on every untrusted boundary, and a full baseline test battery before any
edit. Every peak verdict below names the law that makes it peak — a verdict
without its law is an opinion, not an audit.

---

## 0. Verdict

**One actionable gem found and fixed; every other audited area is at peak and
deliberately untouched.** The single gap (the IndexedDB connection lifecycle
could deadlock a future multi-tab migration) is closed with a tested fix in
`22d181e`. The honest headline of this pass: after the Z1–Z10 and
night-depth-hardening series, the stack has no known outstanding hidden failure
mode on the paths this audit could reach — the value it adds is the negative
results, recorded so future passes re-check assumptions instead of re-deriving
them.

---

## 1. Stability and crash — baseline and stress

- **Baseline (before any edit):** `test:fast` green, `test:crypto` 126/126,
  `type-check` 0 errors, `lint` 0 warnings. No crash, coredump, or engine
  failure surface reproduced from any adversarial input the harnesses model.
- **Adversarial stress paths, re-verified:** the import boundary is bounded
  three deep (5 MB file cap → 10,000-record burn bound → per-record finite/
  bounds gate, `history-io.ts`); hostile KDF envelopes are capped at 256 MiB /
  t 8 / p 4 and fail closed (`KDF_CAPS`, `kdf-ladder.ts:50`); the service
  worker bounds every network wait (3 s cold-start, 8 s refresh) and cannot be
  pinned by a dead radio; the runtime cache trims to 60 entries; a poisoned
  precache entry survives at most a bounded number of navigations (Z10
  round-robin re-digest). No new stress finding.
- **No regressions:** the fix commit adds tests and behavior only when the
  platform announces a version change; the db group stays 18/18, type-check and
  prettier stay clean after the fix.

## 2. Code hygiene — the dragon hunt

Mechanical sweep: every export in `src/lib/utils/*.ts` (the core directory
first, per the perstage rule) checked for references across all runtime files,
tests, scripts, and proofs. Candidates found: 4. Every one verified and
**kept**, each for a named reason:

- `signature.ts` `COPYRIGHT_YEAR` / `LICENSE_LINE` / `SOURCE_LINE` — declared
  public-contract surface (night-ux-orion-2, "ONE place to update" law in the
  file's own header). Deleting a declared contract to satisfy a linter is
  over-engineering.
- `vault-backup.ts` `isVaultWorkerAvailable` — self-used guard (line 96);
  harmless export keyword.
- `backup.ts` `restoreLatestBackup` / `isLocalBackupAvailable` — dormant-by-
  design, tested entry points: the same pattern the codebase already uses for
  `unlockAtRestSessionIfVerified` ("pinned, tested entry point for the future
  unlock surface"). Deleting tested restore capability would reduce LTS value.
- All other test-only exports (KDF caps, floors, strides, constants) are the
  battery pinning invariants — intentional by the proof architecture.

**Verdict: no zombie, stale, duplicate, or redundant code found on the audited
surface.** The duplication pass (hardening-5) already merged the drifted import
pre-guards into `importPlaintextOrFail`.

## 3. Optimization — skip, at peak

The hot paths already carry their profiled optimizations with honest cost
models: the ledger chain checkpoint cache (one chain link per warm append
instead of N async round-trips twice per save, with a soundness law that never
trusts the cache blindly — `ledger-chain.ts` header), the synchronous SHA-256
path, the KDF worker offload with engine-first ordering, the debounced backup
coalescing, and the SW round-robin integrity verify that costs one digest per
navigation. A further micro-optimization here would optimize
milliseconds on paths the cost model already bounds — the definition of
over-engineering this audit refuses.

## 4. Security hardening (white-hat pass)

- **KDF envelope DoS:** already closed (night-depth-hardening-5's read-side
  caps); this audit re-verified the validation gate rejects non-integers,
  wrong hashLen, and cap-exceeding values before any derivation.
- **Purge-guard stale-cache analysis (negative result, recorded):** a locked
  session whose cache still holds plaintext could theoretically bypass the
  purge guard (plaintext is not at-rest-tagged). Traced every reachable
  sequence: rotation captures plaintext and re-seals inside one lock section
  (`ledger-rotation.ts`); `disableEncryption` leaves plaintext persistence
  consistent with the disabled state; no UI lock-while-keeping-verifier path
  exists (`clearAtRestSession` has exactly three callers, all accounted for).
  Not reachable as a semantic violation — no fix warranted.
- **Service worker surface:** message handler origin-checked, same-origin
  fetch scope only, no `eval`-class primitives anywhere in the tree (re-run of
  the internal security audit's sweep on the current head).
- **The one gem (fixed):** see section 6.

## 5. LTS stability

- **The gem:** `db.ts` never installed an `onversionchange` handler. While
  `DB_VERSION` is 1 the handler never fires — which is exactly why the trap
  was invisible: the first future bump would deadlock every background tab
  still holding a connection (the upgrading tab's `request.onblocked` waits on
  them). Fixed in `22d181e` with the standard yield law (close on
  versionchange, reset the cached handle and ready promise) plus a three-case
  battery (`db-versionchange.test.ts`). Zero behavior change at version 1;
  the law exists so the first real migration cannot inherit the trap.
- **Dormant surfaces ledger:** `restoreLatestBackup`,
  `isLocalBackupAvailable`, `unlockAtRestSessionIfVerified` are tested but
  have no runtime caller — they are the pinned entry points the unlock/restore
  UIs will wire. Recorded here so a future audit does not re-flag them as
  dead code.
- **Honest notes, no action:** the at-rest salt write is not transactional
  (two concurrent first-time registrations could race) — `registerAtRestSession`
  is called once per door and every caller is UI-gated, so the race is
  theoretical; `dbBackupSave` resolution rides `tx.oncomplete` like every
  write (the durability contract holds uniformly).

---

## 6. Per-area verdict table (Z-4 sharpest skills)

| Area                      | Verdict         | The law that makes it peak                                                                                |
| ------------------------- | --------------- | --------------------------------------------------------------------------------------------------------- |
| `crypto.ts`               | peak            | pure `decrypt()` (night-cafe-9 side-effect law), verifier-anchored doors only, honest legacy fallback     |
| `crypto-primitives.ts`    | peak            | single-ownership zeroization, byte-identical engine order (wasm → noble), leaf module no cycles           |
| `kdf-ladder.ts`           | peak            | OWASP floor + read-side caps fail-closed; tier variance rides the envelope (Z4 cross-device contract)     |
| `at-rest.ts`              | peak            | session-gated seal, purge-guard semantics, fail-open documented (preservation beats coverage)             |
| `ledger-chain.ts`         | peak            | cache never trusted blindly — every compute re-derives all verification digests                           |
| `ledger-rotation.ts`      | peak            | verify → capture → swap → re-seal → re-anchor in ONE lock section; frozen-verdict honesty                 |
| `ledger-lock.ts`          | peak            | honest advisory threat model (out-of-band writers bypass by design), reentrancy guard, fallback queue     |
| `storage.ts`              | peak            | per-key seq queue (last write always commits), purge guard, seal mirror seq tokens                        |
| `history-io.ts`           | peak            | three-deep import bounds, forgeable-legacy honesty, chain cross-check on v4                               |
| `backup.ts`               | peak            | restore key allowlist, witness tombstone law, OPFS fallback home                                          |
| `db.ts`                   | peak → hardened | tx-completion durability contract, strict hint — now plus the versionchange yield law (this pass)         |
| `vault-opfs.ts`           | peak            | write + FLUSH + close, honest limits stated in-file                                                       |
| `service-worker/index.ts` | peak            | install-time integrity manifest, activate gate, Z10 round-robin, bounded windows, origin-checked messages |
| `hooks.server.ts` (CSP)   | peak            | per-directive allowlist, no wildcards, preview-only toolbar grants                                        |

## 7. Re-verification commands

```sh
bun run test:fast && bun run test:crypto        # baseline green (126/126 crypto)
bunx vitest run src/lib/utils/__tests__/db-versionchange.test.ts
node -e "1" && grep -n "onversionchange" src/lib/utils/db.ts   # the gem, in-tree
# dragon hunt (mechanical): exports with no runtime or test reference
#   — method documented in the audit, run per-directory, core first
```

---

## 8. Closing statement

This pass went hunting for depth-hardening gems and found a stack whose depth
is already its defense: ten generations of named laws (Z1–Z10, the hardening
series) each closing a failure mode with a test pinned to it. The single gem —
a migration trap that could only fire on a future schema bump — was fixed and
pinned so the LTS horizon inherits the yield law before it inherits the trap.
Everything else this audit touched, it verified and left alone; the skip
decisions are recorded above with their reasons, because a skip without a
reason is how staleness starts.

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
