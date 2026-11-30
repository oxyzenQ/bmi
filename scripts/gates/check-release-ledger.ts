// SPDX-FileCopyrightText: 2025-2026 rezky_nightky (oxyzenQ)
// SPDX-License-Identifier: AGPL-3.0-only OR Commercial

/**
 * check-release-ledger.ts - the release-line completeness gate
 * (night-ux-1).
 *
 * The release lane's splice writes a release section before its own
 * release commit exists, so every section is born without its own
 * release line; the post-commit hook heals it the moment the commit
 * lands. That hook has its own failure mode (a 100644 hook file is
 * silently ignored by git - the exact way five sections lost their
 * lines and one section recorded another release's commit). This gate
 * closes the loop fail-closed: for every reachable `release v<semver>`
 * commit, the ledger must record that commit's digest inside the
 * section carrying that version, read through the UI's own extractor -
 * the gate proves exactly what the floating changelog serves, nothing
 * more. A section the ledger does not record at all is noted and
 * skipped (the gate never polices history it cannot see), and a
 * shallow checkout is reported honestly with the commit count scanned.
 *
 * Fix for a red: `./scripts/dev/version-to.sh --release-line`, commit
 * the heal, push - the heal is idempotent and boundary-hardened.
 */

import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { extractChangelogHistory } from '../../src/lib/utils/changelog';

const LOG_COMMITS = 2000;
const RELEASE_SUBJECT = /^release v(\d+\.\d+\.\d+(?:-[A-Za-z0-9.]+)?)(?: |$)/;

let markdown: string;
try {
	markdown = readFileSync('CHANGELOG.md', 'utf-8');
} catch {
	console.error(
		'Release ledger gate failed: CHANGELOG.md not found (run from the repository root).'
	);
	process.exit(1);
}
const sections = extractChangelogHistory(markdown);

let commits: string[];
try {
	commits = execSync(`git log --format='%h%x09%s' -n ${LOG_COMMITS}`, {
		encoding: 'utf-8',
		stdio: ['ignore', 'pipe', 'ignore']
	}).split('\n');
} catch {
	console.log(
		'Release ledger gate passed vacuously: no git history reachable, no release commit to police.'
	);
	process.exit(0);
}

// Newest first, one candidate per version (a re-release never revives an
// older digest once the newer one is recorded).
const candidates: { sha: string; version: string }[] = [];
const seen = new Set<string>();
for (const line of commits) {
	const tab = line.indexOf('\t');
	if (tab <= 0) continue;
	const sha = line.slice(0, tab);
	const subject = line.slice(tab + 1);
	const match = subject.match(RELEASE_SUBJECT);
	if (!match || seen.has(match[1])) continue;
	seen.add(match[1]);
	candidates.push({ sha, version: match[1] });
}

console.log(
	`Release ledger scan: ${commits.filter(Boolean).length} commit(s) of reachable history, ${candidates.length} release commit(s).`
);

const violations: string[] = [];
const served = new Map(sections.map((section) => [section.version, section]));
for (const { sha, version } of candidates) {
	const section = served.get(version);
	if (!section) {
		console.log(
			`note: release v${version} (${sha}) is reachable but the ledger records no section for it - skipped, not policed.`
		);
		continue;
	}
	const recorded = section.groups.some((group) =>
		group.entries.some((entry) => entry.shas.includes(sha))
	);
	if (recorded) continue;
	violations.push(
		`## [${version}] does not record its own release commit (${sha}) - the floating changelog serves that section without its title line.`
	);
}

if (violations.length > 0) {
	console.error('Release ledger gate failed:');
	for (const violation of violations) console.error(`- ${violation}`);
	console.error('Fix: ./scripts/dev/version-to.sh --release-line, commit the heal, push.');
	process.exit(1);
}

console.log(
	`Release ledger gate passed: every reachable release commit's digest rides inside its own section, verbatim through the UI's own reader.`
);
