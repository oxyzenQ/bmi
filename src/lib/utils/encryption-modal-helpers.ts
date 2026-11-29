// SPDX-FileCopyrightText: 2025-2026 rezky_nightky (oxyzenQ)
// SPDX-License-Identifier: AGPL-3.0-only OR Commercial

import type { EncryptionErrorSeverity } from '#lib/types/encryption-modal.ts';

export function getEncryptionErrorSeverity(
	errorCode?: string,
	hasLocalError = false
): EncryptionErrorSeverity {
	if (hasLocalError) return 'default';
	if (!errorCode) return 'default';
	if (errorCode === 'integrity_failed' || errorCode === 'wrong_passphrase') return 'danger';
	if (errorCode === 'corrupted_file') return 'warning';
	return 'default';
}

export function getEncryptionErrorDescriptionKey(errorCode?: string): string {
	if (errorCode === 'wrong_passphrase') return 'crypto.error_wrong_passphrase_desc';
	if (errorCode === 'corrupted_file') return 'crypto.error_corrupted_desc';
	if (errorCode === 'integrity_failed') return 'crypto.error_tampered_desc';
	return '';
}
