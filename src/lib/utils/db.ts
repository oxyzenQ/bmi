// SPDX-FileCopyrightText: 2025-2026 rezky_nightky (oxyzenQ)
// SPDX-License-Identifier: AGPL-3.0-only OR Commercial

/**
 * Lightweight IndexedDB wrapper for BMI Stellar.
 *
 * Provides a simple key-value store backed by IndexedDB,
 * with no external dependencies. Used as the durable store
 * behind the synchronous storage.ts cache layer.
 *
 * Schema versioning enables safe future migrations.
 *
 * Durability contract: every write promise settles on transaction
 * completion (tx.oncomplete), never on request-level success, so a
 * mid-commit abort is always observed by the caller as a rejection.
 *
 * Durability hint (night-frontier-Z2): every write transaction opens
 * with `durability: 'strict'` — the user agent may consider the commit
 * successful only after the changes reach persistent storage. Chromium
 * relaxed the implicit default from strict to relaxed in Chrome 121, so
 * the explicit hint is what keeps the ledger's fsync-at-commit posture.
 * It is a hint, not a guarantee (spec: "may consider"); engines outside
 * the Baseline-2024 set may ignore it. Readonly transactions stay on the
 * default — the hint only costs on commit.
 */

import { warnDev } from './warn-dev';

// ── Constants ──
const DB_NAME = 'bmi-calculator';
const DB_VERSION = 1;
const STORE_KV = 'keyvalue';
const STORE_BACKUPS = 'backups';
const STORE_META = 'meta';

/** Strict-durability hint applied to every write transaction. */
export const DURABLE_WRITE = { durability: 'strict' } as const;

// ── Types ──
export interface BackupRecord {
	id?: number; // auto-increment
	timestamp: number;
	appVersion: string;
	recordCount: number;
	data: string; // JSON string of all stored key-value pairs
}

// ── Database opening ──

let _db: IDBDatabase | null = null;
let _dbReady: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
	if (_db) return Promise.resolve(_db);
	if (_dbReady) return _dbReady;

	_dbReady = new Promise((resolve, reject) => {
		const request = indexedDB.open(DB_NAME, DB_VERSION);

		request.onupgradeneeded = (_event) => {
			const db = request.result;

			// Key-value store (primary data)
			if (!db.objectStoreNames.contains(STORE_KV)) {
				db.createObjectStore(STORE_KV, { keyPath: 'key' });
			}

			// Backups store (auto-increment id)
			if (!db.objectStoreNames.contains(STORE_BACKUPS)) {
				const bs = db.createObjectStore(STORE_BACKUPS, { keyPath: 'id', autoIncrement: true });
				bs.createIndex('timestamp', 'timestamp', { unique: false });
			}

			// Meta store (schema version, migration flags, encryption settings)
			if (!db.objectStoreNames.contains(STORE_META)) {
				db.createObjectStore(STORE_META, { keyPath: 'key' });
			}
		};

		request.onsuccess = () => {
			_db = request.result;
			// Multi-tab upgrade law (night-zen-lts-Z-3): a held connection
			// blocks another tab's version upgrade (request.onblocked) until
			// this side closes. When the user agent announces a version
			// change, this stale connection yields immediately — the cached
			// handle and ready promise reset so the next openDb() call opens
			// fresh. Without this handler, any future DB_VERSION bump would
			// deadlock every background tab still running the previous
			// bundle. No-op today (DB_VERSION never bumped) — the handler
			// exists so the first real migration cannot inherit the trap.
			_db.onversionchange = () => {
				_db?.close();
				_db = null;
				_dbReady = null;
			};
			resolve(_db);
		};

		request.onerror = () => {
			reject(new Error(`IndexedDB open failed: ${request.error?.message}`));
		};
	});

	return _dbReady;
}

// ── Key-Value operations ──

/** Write a key-value pair to IndexedDB. */
export async function dbSet(key: string, value: string): Promise<void> {
	const db = await openDb();
	return new Promise((resolve, reject) => {
		const tx = db.transaction(STORE_KV, 'readwrite', DURABLE_WRITE);
		const store = tx.objectStore(STORE_KV);
		const req = store.put({ key, value });
		req.onerror = () => {};
		// Durability: resolve on transaction COMMIT, not on request
		// success — a request can succeed and still be rolled back
		// by a mid-commit abort. onabort/onerror carry the outcome.
		tx.oncomplete = () => resolve();
		tx.onabort = () => reject(tx.error ?? new Error('transaction aborted'));
		tx.onerror = () => reject(tx.error ?? req.error ?? new Error('transaction failed'));
	});
}

/** Delete a key from IndexedDB. */
export async function dbRemove(key: string): Promise<void> {
	const db = await openDb();
	return new Promise((resolve, reject) => {
		const tx = db.transaction(STORE_KV, 'readwrite', DURABLE_WRITE);
		const store = tx.objectStore(STORE_KV);
		const req = store.delete(key);
		req.onerror = () => {};
		// Durability: resolve on transaction COMMIT, not on request
		// success — a request can succeed and still be rolled back
		// by a mid-commit abort. onabort/onerror carry the outcome.
		tx.oncomplete = () => resolve();
		tx.onabort = () => reject(tx.error ?? new Error('transaction aborted'));
		tx.onerror = () => reject(tx.error ?? req.error ?? new Error('transaction failed'));
	});
}

/** Get all key-value entries from IndexedDB. */
export async function dbGetAll(): Promise<Array<{ key: string; value: string }>> {
	const db = await openDb();
	return new Promise((resolve, reject) => {
		const tx = db.transaction(STORE_KV, 'readonly');
		const store = tx.objectStore(STORE_KV);
		const req = store.getAll();
		req.onsuccess = () => resolve(req.result ?? []);
		req.onerror = () => reject(req.error);
	});
}

// ── Meta operations ──

/** Read a meta value. */
export async function dbMetaGet(key: string): Promise<string | null> {
	const db = await openDb();
	return new Promise((resolve, reject) => {
		const tx = db.transaction(STORE_META, 'readonly');
		const store = tx.objectStore(STORE_META);
		const req = store.get(key);
		req.onsuccess = () => {
			const result = req.result as { key: string; value: string } | undefined;
			resolve(result?.value ?? null);
		};
		req.onerror = () => reject(req.error);
	});
}

/** Write a meta value. */
export async function dbMetaSet(key: string, value: string): Promise<void> {
	const db = await openDb();
	return new Promise((resolve, reject) => {
		const tx = db.transaction(STORE_META, 'readwrite', DURABLE_WRITE);
		const store = tx.objectStore(STORE_META);
		const req = store.put({ key, value });
		req.onerror = () => {};
		// Durability: resolve on transaction COMMIT, not on request
		// success — a request can succeed and still be rolled back
		// by a mid-commit abort. onabort/onerror carry the outcome.
		tx.oncomplete = () => resolve();
		tx.onabort = () => reject(tx.error ?? new Error('transaction aborted'));
		tx.onerror = () => reject(tx.error ?? req.error ?? new Error('transaction failed'));
	});
}

// ── Backup operations ──

/** Save a backup record. Returns the auto-generated id. */
export async function dbBackupSave(record: Omit<BackupRecord, 'id'>): Promise<number> {
	const db = await openDb();
	return new Promise((resolve, reject) => {
		const tx = db.transaction(STORE_BACKUPS, 'readwrite', DURABLE_WRITE);
		const store = tx.objectStore(STORE_BACKUPS);
		const req = store.add(record);
		req.onerror = () => {};
		// Resolve with the generated id only after the commit.
		tx.oncomplete = () => resolve(req.result as number);
		tx.onabort = () => reject(tx.error ?? new Error('transaction aborted'));
		tx.onerror = () => reject(tx.error ?? req.error ?? new Error('transaction failed'));
	});
}

/** Get all backups sorted by timestamp descending (newest first). */
export async function dbBackupGetAll(): Promise<BackupRecord[]> {
	const db = await openDb();
	return new Promise((resolve, reject) => {
		const tx = db.transaction(STORE_BACKUPS, 'readonly');
		const store = tx.objectStore(STORE_BACKUPS);
		const index = store.index('timestamp');
		const req = index.getAll();
		req.onsuccess = () => {
			const records = (req.result as BackupRecord[]).sort((a, b) => b.timestamp - a.timestamp);
			resolve(records);
		};
		req.onerror = () => reject(req.error);
	});
}

/** Delete a backup by id. */
export async function dbBackupDelete(id: number): Promise<void> {
	const db = await openDb();
	return new Promise((resolve, reject) => {
		const tx = db.transaction(STORE_BACKUPS, 'readwrite', DURABLE_WRITE);
		const store = tx.objectStore(STORE_BACKUPS);
		const req = store.delete(id);
		req.onerror = () => {};
		// Durability: resolve on transaction COMMIT, not on request
		// success — a request can succeed and still be rolled back
		// by a mid-commit abort. onabort/onerror carry the outcome.
		tx.oncomplete = () => resolve();
		tx.onabort = () => reject(tx.error ?? new Error('transaction aborted'));
		tx.onerror = () => reject(tx.error ?? req.error ?? new Error('transaction failed'));
	});
}

/** Get the most recent backup. */
export async function dbBackupLatest(): Promise<BackupRecord | null> {
	const all = await dbBackupGetAll();
	return all[0] ?? null;
}

// ── Utility ──

/**
 * Check if IndexedDB is available in this context.
 */
export function isIndexedDbAvailable(): boolean {
	try {
		return typeof indexedDB !== 'undefined';
	} catch (err) {
		warnDev('db', 'isIndexedDbAvailable', 'IndexedDB availability check failed', err);
		return false;
	}
}

/** Close the database connection (for cleanup / testing). */
export function dbClose(): void {
	if (_db) {
		_db.close();
		_db = null;
		_dbReady = null;
	}
}
