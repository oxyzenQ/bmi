// SPDX-FileCopyrightText: 2025-2026 rezky_nightky (oxyzenQ)
// SPDX-License-Identifier: AGPL-3.0-only OR Commercial

// Mock for SvelteKit's $app/env (used by vitest; kit 3 renamed the module)
export const browser = true;
export const dev = false;
export const building = false;
export const version = 'test';
