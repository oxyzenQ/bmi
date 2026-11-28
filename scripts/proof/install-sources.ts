// SPDX-FileCopyrightText: 2025-2026 rezky_nightky (oxyzenQ)
// SPDX-License-Identifier: AGPL-3.0-only OR Commercial

/**
 * The install-flow E2E claim (night-silent-2): the PWA install surface
 * gets the same real-browser battery the seal custody has. The offline
 * (P4) and vault (P12) flows already ride the harness; the install
 * criteria complete the install/offline/backup trio the engineering
 * audit lists as the E2E gap. The probe reads the manifest link the
 * shell actually declares, fetches it from the production build, decodes
 * every icon's PNG header, and compares the decoded dimensions against
 * the declared sizes — a declared size that lies fails the claim.
 */

import type { CdpPage } from './cdp-client';

/** The install-flow verdict the claim asserts on. */
type InstallProbeVerdict = {
	ok: boolean;
	failing: string;
	manifest: {
		name: string;
		short_name: string;
		start_url: string;
		display: string;
		icons: Array<{ src: string; sizes: string; purpose: string }>;
	};
	icons: Array<{
		src: string;
		declared: string;
		purpose: string;
		status: number;
		actual: string;
	}>;
	sw: { scope: string; armed: boolean } | null;
};

/** Page-context probe: the manifest link the shell declares, every
 * icon's real decoded size, and the live service-worker registration. */
const INSTALL_MANIFEST_AUDIT = `async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const link = document.querySelector('link[rel="manifest"]');
  if (!link) return { ok: false, failing: 'the shell declares no manifest link', manifest: null, icons: [], sw: null };
  const href = link.getAttribute('href');
  const res = await fetch(href);
  if (!res.ok) return { ok: false, failing: 'manifest fetch ' + res.status, manifest: null, icons: [], sw: null };
  const manifest = await res.json();
  const readPngSize = (bytes) => {
    const sig = [137, 80, 78, 71, 13, 10, 26, 10];
    for (let i = 0; i < 8; i++) if (bytes[i] !== sig[i]) return null;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    return { w: view.getUint32(16), h: view.getUint32(20) };
  };
  const icons = [];
  for (const icon of manifest.icons || []) {
    const iconRes = await fetch(icon.src);
    if (!iconRes.ok) {
      icons.push({ src: icon.src, declared: icon.sizes || '', purpose: icon.purpose || '', status: iconRes.status, actual: 'fetch-failed' });
      continue;
    }
    const bytes = new Uint8Array(await iconRes.arrayBuffer());
    const size = readPngSize(bytes);
    icons.push({
      src: icon.src,
      declared: icon.sizes || '',
      purpose: icon.purpose || '',
      status: iconRes.status,
      actual: size ? size.w + 'x' + size.h : 'not-png'
    });
  }
  let sw = null;
  const deadline = Date.now() + 8000;
  while (Date.now() < deadline) {
    const reg = await navigator.serviceWorker.getRegistration();
    if (reg) {
      sw = { scope: reg.scope, armed: Boolean(reg.active || reg.installing || reg.waiting) };
      break;
    }
    await wait(300);
  }
  return { ok: true, failing: '', manifest, icons, sw };
}`;

/**
 * The P17 install claim (night-silent-2): run the probe against the
 * production build and assert every Chrome installability criterion
 * fail-closed — the manifest link resolves, name/short_name/start_url
 * stand, display is standalone, the 192+512 any-purpose pair plus the
 * maskable tier ride, every icon's decoded PNG size matches its
 * declaration, and the service-worker registration is live.
 */
export async function runInstallClaim(
	page: CdpPage,
	prove: (label: string, fn: () => Promise<string>) => Promise<void>
): Promise<void> {
	await prove(
		'P17 install flow: the production build serves a Chrome-installable manifest (the shell-declared link resolves, every icon decodes to its declared PNG size, the 192+512 any pair and the maskable tier ride, display is standalone, the service worker is live)',
		async () => {
			const audit = await page.evaluate<InstallProbeVerdict>(INSTALL_MANIFEST_AUDIT);
			const failing: string[] = [];
			if (!audit.ok) failing.push(audit.failing);
			if (audit.ok) {
				const m = audit.manifest;
				if (!m.name || !m.short_name) failing.push('missing name/short_name');
				if (!m.start_url) failing.push('missing start_url');
				if (m.display !== 'standalone') failing.push(`display=${String(m.display)}`);
				const parse = (icon: { declared: string }) => {
					const pair = icon.declared.split(' ')[0].split('x');
					return { w: parseInt(pair[0], 10), h: parseInt(pair[1], 10) };
				};
				for (const icon of audit.icons) {
					if (icon.status !== 200) failing.push(`${icon.src} status ${String(icon.status)}`);
					else if (icon.actual !== icon.declared)
						failing.push(`${icon.src} decodes ${icon.actual}, declared ${icon.declared}`);
				}
				const anyPurpose = audit.icons.filter((i) => i.purpose === 'any').map(parse);
				if (!anyPurpose.some((p) => p.w >= 192 && p.h >= 192)) failing.push('no 192px any icon');
				if (!anyPurpose.some((p) => p.w >= 512 && p.h >= 512)) failing.push('no 512px any icon');
				if (!audit.icons.some((i) => i.purpose === 'maskable')) failing.push('no maskable icon');
				if (!audit.sw || !audit.sw.armed) failing.push('no live service-worker registration');
			}
			const failingList = failing.join('; ');
			if (failing.length > 0) throw new Error(`install criteria failed: ${failingList}`);
			return `manifest installable (${String(audit.icons.length)} icons decode exact, sw scope ${audit.sw ? audit.sw.scope : '?'})`;
		}
	);
}
