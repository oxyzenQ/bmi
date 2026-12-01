// SPDX-FileCopyrightText: 2025-2026 rezky_nightky (oxyzenQ)
// SPDX-License-Identifier: AGPL-3.0-only OR Commercial

// @vitest-environment node
//
// Multi-tab upgrade battery (night-zen-lts-Z-3): every opened connection
// must install an `onversionchange` handler that closes the stale handle
// and resets the cached ready promise, so a future DB_VERSION bump can
// never be blocked by a background tab still running the previous bundle
// (request.onblocked would otherwise hold the upgrade forever). No-op
// while DB_VERSION stays 1 — the law exists so the first real migration
// cannot inherit the trap.

import { describe, it, expect, vi, beforeEach } from 'vitest';

const fakeDb = vi.hoisted(() => ({
	openCalls: 0,
	connections: [] as Array<{ close: ReturnType<typeof vi.fn>; onversionchange: unknown }>
}));

vi.stubGlobal('indexedDB', {
	open: vi.fn(() => {
		fakeDb.openCalls++;
		const connection = {
			objectStoreNames: { contains: () => true },
			close: vi.fn(),
			onversionchange: null as unknown,
			transaction: () => {
				const tx = {
					oncomplete: null as (() => void) | null,
					onabort: null,
					onerror: null,
					objectStore: () => ({
						put: () => ({}),
						get: () => {
							const req = { result: undefined, onsuccess: null as (() => void) | null };
							queueMicrotask(() => req.onsuccess?.());
							return req;
						}
					})
				};
				queueMicrotask(() => tx.oncomplete?.());
				return tx;
			}
		};
		fakeDb.connections.push(connection);
		const req = {
			onsuccess: null as (() => void) | null,
			onerror: null,
			result: connection
		};
		queueMicrotask(() => req.onsuccess?.());
		return req;
	})
});

import { dbSet, dbClose } from '../db';

beforeEach(() => {
	dbClose();
	fakeDb.openCalls = 0;
	fakeDb.connections.length = 0;
});

describe('multi-tab upgrade yield (night-zen-lts-Z-3)', () => {
	it('every opened connection installs an onversionchange handler', async () => {
		await dbSet('bmi.history', '[]');
		expect(fakeDb.openCalls).toBe(1);
		const connection = fakeDb.connections[0];
		expect(typeof connection.onversionchange).toBe('function');
	});

	it('firing the handler closes the stale connection and resets the ready promise', async () => {
		await dbSet('bmi.history', '[]');
		const connection = fakeDb.connections[0];
		expect(connection.close).not.toHaveBeenCalled();

		(connection.onversionchange as () => void)();

		expect(connection.close).toHaveBeenCalledTimes(1);
	});

	it('the next write after a version change opens a fresh connection', async () => {
		await dbSet('bmi.history', '[]');
		const stale = fakeDb.connections[0];
		expect(fakeDb.openCalls).toBe(1);

		(stale.onversionchange as () => void)();
		await dbSet('bmi.history', '[]');

		expect(fakeDb.openCalls).toBe(2);
		expect(fakeDb.connections[1]).not.toBe(stale);
	});
});
