// SPDX-FileCopyrightText: 2025-2026 rezky_nightky (oxyzenQ)
// SPDX-License-Identifier: AGPL-3.0-only OR Commercial

/**
 * The seal-custody proof sources (night-silent-1): the P8/P16 page-side
 * probes and the harness-side flow that drives them. Split out of
 * page-sources.ts and run-proof.ts so both stay under their recorded
 * LOC watermarks — the ratchet law takes the growth as a new file,
 * visible in the diff, not as silently raised watermarks.
 */

import type { CdpPage } from './cdp-client';
import { FILL_AND_CALC, SEAL_CUSTODY_AUDIT } from './page-sources';

/** The P16 verdict (night-frontier-Z8): the wasm seat presence plus the envelope law. */
export type SealCustodyVerdict = {
	wasm: { count: number; bytes: number };
	envelope: { v: number; ivBytes: number; chkMatches: boolean };
	sealed: boolean;
};

/** night-silent-1 (P8/P16): the sealed-ledger seed for BOTH homes. The
 * initStorage mirror law treats IndexedDB as the durable truth and
 * re-syncs the localStorage mirror from it on every cold load, so a
 * mirror-only seed never survives the reload — the purge-guard probe
 * needs the sealed value in the same tri-home state a real sealed
 * ledger holds (IDB truth + localStorage mirror). */
export const SEED_SEALED_LEDGER = `async () => {
  const envelope = 'bmi-at-rest-v1:c2VhbGVkLWxlZGdlci1ob25lc3Q=';
  localStorage.setItem('bmi.history', envelope);
  await new Promise((resolve, reject) => {
    const open = indexedDB.open('bmi-calculator', 1);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      try {
        const tx = db.transaction('keyvalue', 'readwrite');
        tx.objectStore('keyvalue').put({ key: 'bmi.history', value: envelope });
        tx.oncomplete = () => { db.close(); resolve(true); };
        tx.onerror = () => { db.close(); reject(tx.error); };
      } catch (e) { db.close(); reject(e); }
    };
  });
  return true;
}`;

/** night-cafe-10 (P16): drive the real cold-load unlock door. The
 * passphrase must prove itself against the stored verifier before any
 * seat installs; the form disappears when the unlock resolves, and a
 * wrong passphrase surfaces the role=alert error the door renders. */
export const UNLOCK_DOOR_SUBMIT = `async ({ passphrase }) => {
  const deadline = Date.now() + 10000;
  let form = null;
  while (Date.now() < deadline) {
    form = document.querySelector('form.unlock-form');
    if (form) break;
    await new Promise((r) => setTimeout(r, 300));
  }
  if (!form) throw new Error('the cold-load unlock door was never offered');
  const input = form.querySelector('#unlock-passphrase');
  if (!input) throw new Error('missing unlock passphrase input');
  input.value = passphrase;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await new Promise((r) => setTimeout(r, 400));
  const submit = form.querySelector('.unlock-submit');
  if (!submit) throw new Error('missing unlock submit button');
  submit.click();
  const gone = Date.now() + 30000;
  while (Date.now() < gone) {
    const err = document.querySelector('.unlock-error');
    if (err) throw new Error('unlock refused: ' + (err.textContent || '').trim());
    if (!document.querySelector('form.unlock-form')) return true;
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error('the unlock door never resolved');
}`;

/**
 * The P16 seal-custody flow (night-frontier-Z8, night-cafe-9,
 * night-cafe-10): cold-load, seed the sealed ledger in both homes, and
 * cold-load again so the unlock door is offered; the passphrase proves
 * itself against the verifier the establish-import claim recorded, the
 * registered session loads the engine seats on the main thread, and the
 * legit save seals the ledger into a valid envelope. Returns the audit
 * verdict; the caller owns the fail-closed assertions.
 */
export async function runSealCustodyFlow(
	page: CdpPage,
	baseUrl: string,
	sleep: (ms: number) => Promise<void>,
	settleAfterCalc: () => Promise<void>
): Promise<SealCustodyVerdict> {
	await page.navigate(`${baseUrl}/`);
	await sleep(3000);
	await page.evaluate(SEED_SEALED_LEDGER);
	await page.navigate(`${baseUrl}/`);
	await sleep(3000);
	await page.evaluate(UNLOCK_DOOR_SUBMIT, { passphrase: 'proof-harness-passphrase-1' });
	await page.evaluate(FILL_AND_CALC, { age: 30, height: 175, weight: 70.5 });
	await sleep(2000);
	await settleAfterCalc();
	return page.evaluate<SealCustodyVerdict>(SEAL_CUSTODY_AUDIT);
}
