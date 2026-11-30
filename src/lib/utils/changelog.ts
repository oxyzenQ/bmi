// SPDX-FileCopyrightText: 2025-2026 rezky_nightky (oxyzenQ)
// SPDX-License-Identifier: AGPL-3.0-only OR Commercial

/**
 * The Keep-a-Changelog ledger reader: pure string work over the
 * repository's CHANGELOG.md - no network, no runtime file access. The
 * vite config serves the result as a virtual module at build time, so
 * the bundle carries the recorded release history and every build
 * re-reads the ledger: there is no generated artifact that can go
 * stale, and the "latest commit" churn never reaches the UI.
 */

export interface ChangelogEntry {
	/** The entry text, with the ledger's markdown bold markers stripped. */
	text: string;
	/** The commit digests recorded in the reference slot `_(abc1234)_` or
	 *  `_(abc1234, def5678)_` - one pill per digest in the UI. */
	shas: string[];
}

export interface ChangelogGroup {
	/** The `### Heading` title; empty when bullets precede any heading. */
	title: string;
	entries: ChangelogEntry[];
}

export interface ChangelogSection {
	version: string;
	groups: ChangelogGroup[];
}

/** Split `entry text _(abc1234)_` (or a comma list `_(abc1234, def5678)_`)
 *  into the text plus its digests. Returns null when the text carries
 *  plaintext identity the redaction cannot clear (the fail-closed ship
 *  path - the entry stays in the ledger, never in the bundle). */
function parseEntry(raw: string): ChangelogEntry | null {
	const text = raw.replaceAll('**', '').trim();
	const shaMatch = text.match(/ _\(([0-9a-f]{7,40}(?:,[ ]?[0-9a-f]{7,40})*)\)_$/);
	const shas = shaMatch ? shaMatch[1].split(',').map((sha) => sha.trim()) : [];
	const body = shaMatch ? text.slice(0, shaMatch.index).trimEnd() : text;
	// The ship-path identity law: the ledger records everything, the
	// bundle carries no plaintext identity. Mechanical redaction first
	// (a quoted historical string naming the builder reads as "the
	// builder" once served), then the fail-closed assert - an entry a
	// redaction cannot clear is dropped whole, the same law the ritual
	// filter enforces.
	const redacted = IDENTITY_REDACTIONS.reduce(
		(carry, [pattern, replacement]) => carry.replace(pattern, replacement),
		body
	);
	if (IDENTITY_NEEDLES.some((needle) => redacted.includes(needle))) return null;
	return { text: redacted, shas };
}

/**
 * The signature-verification ritual bullets the release tooling records
 * in the ledger (`- **** _(gpg: Signature made ...)_`): empty subjects,
 * the verification output riding in the reference slot. They are
 * provenance noise, not release content, and they carry the signer
 * identity - the one material the artifact provenance gate forbids in
 * any shipped payload (scripts/gates/check-artifact-provenance.ts,
 * identityNeedles: CI #719 shipped the signer contact inside the
 * version section the app bundles). The ledger keeps the ritual; every
 * consumer of this extractor - the virtual module and the UI it feeds -
 * ships without it.
 *
 * The shape is matched on the stable part, not on one paste: the
 * verification output always opens with the literal `(gpg:`, and the
 * markdown decoration in front of it is variance from the paste, not
 * content. Any run of bold markers, italic slots, and spaces before
 * that literal marks the bullet as ritual (`- **** _(gpg: ...)_`,
 * `- **_(gpg: ...)_**`, `- _**(gpg: ...)**_`, a bare or widened
 * reference slot) - the ritual output itself never starts a real
 * release entry, so the match cannot eat a genuine one.
 */
const GPG_RITUAL_BULLET = /^[*_ \t]*\(gpg:/;

/**
 * The ship-path identity law (night-ux-1, the join that surfaced
 * history): the parser serves the ledger's full wrapped text, and some
 * of that history quotes strings that name the builder (an old footer
 * read `BMI Stellar - by rezky_nightky (oxyzenQ) - vN`). The artifact
 * provenance gate forbids plaintext identity in ANY shipped payload
 * (scripts/gates/check-artifact-provenance.ts, identityNeedles; CI #719
 * shipped the signer contact inside the version section the app
 * bundles) - the runtime surfaces carry the identity masked instead
 * (decimal BigInt words decoded client-side). The ship path follows the
 * same law: the builder's name redacts to the project's neutral noun,
 * the brand material the gate deliberately tolerates (the bare repo
 * URL, the bare oxyzenQ brand) passes untouched, and any entry a
 * redaction cannot clear drops whole. The needles are kept in step with
 * the artifact gate's identityNeedles by hand - the manifest/authors
 * needles there are computed runtime material, not literals.
 */
const IDENTITY_NEEDLES = [
	'rezky_nightky',
	'oxyzenQ)',
	'(oxyzenQ)',
	'oxyzenQ@proton.me',
	'Official Build by rezky_nightky'
];

/** The mechanical redactions, most specific pair first. */
const IDENTITY_REDACTIONS: [RegExp, string][] = [
	[/rezky_nightky \(oxyzenQ\)/g, 'the builder'],
	[/rezky_nightky/g, 'the builder'],
	[/\(oxyzenQ\)/g, '(the builder)'],
	[/oxyzenQ@proton\.me/g, "the builder's contact"]
];

/**
 * The book headings that organize the ledger but record no release
 * content of their own. `## [Released]` holds the bare version ledger
 * (the newest-first list the release tooling maintains) and
 * `## [Unreleased]` holds the fresh anchor that starts empty after
 * every release - their bodies are bookkeeping, never shipped content.
 */
const LEDGER_BOOK_HEADINGS = new Set(['Unreleased', 'Released']);

const RELEASE_HEADING = /^## \[([^\]]+)\](?:\s.*)?$/;

/**
 * One release section under construction: the heading's version plus
 * the groups and bullets collected until the next `## ` heading. Bullets
 * accumulate as raw text - the ledger wraps long bullets across lines
 * (prettier's own continuation indent), so an entry's full text only
 * exists once the wrap joins; parsing happens at finalize time.
 */
interface SectionBuilder {
	version: string;
	groups: { title: string; raws: string[] }[];
	current: { title: string; raws: string[] } | null;
}

/** Close a builder: join the wraps, parse the entries, prune the shells. */
function finalize(builder: SectionBuilder | null, sections: ChangelogSection[]): void {
	if (!builder) return;
	// The ritual filter can empty a group out (a heading followed only by
	// ritual bullets); the payload invariant is that a shipped group
	// carries at least one entry, so prune the shells. A section left
	// with no groups at all is no section: it never enters the history,
	// so the UI cannot render a version heading over a blank body.
	const filled = builder.groups
		.map((group) => ({
			title: group.title,
			entries: group.raws.map(parseEntry).filter((entry): entry is ChangelogEntry => entry !== null)
		}))
		.filter((group) => group.entries.length > 0);
	if (filled.length === 0) return;
	sections.push({ version: builder.version, groups: filled });
}

/**
 * Walk the whole ledger and return every recorded release section,
 * newest first (the file's own order). Book headings and their bodies
 * never ship, ritual bullets ride out of every section, and a section
 * that dissolves into ritual alone is dropped - the history carries
 * exactly what the ledger recorded, nothing invented, nothing hidden.
 */
export function extractChangelogHistory(markdown: string): ChangelogSection[] {
	const sections: ChangelogSection[] = [];
	let builder: SectionBuilder | null = null;
	let collecting = false;
	for (const line of markdown.split(/\r?\n/)) {
		const heading = line.match(RELEASE_HEADING);
		if (heading) {
			finalize(builder, sections);
			const version = heading[1].trim().replace(/^v/, '');
			// The book headings organize the ledger instead of recording a
			// release; only a real version heading opens a collecting block.
			collecting = version.length > 0 && !LEDGER_BOOK_HEADINGS.has(version);
			builder = collecting ? { version, groups: [], current: null } : null;
			continue;
		}
		if (/^## /.test(line)) {
			// A non-release `## ` heading closes whatever was collecting.
			finalize(builder, sections);
			collecting = false;
			builder = null;
			continue;
		}
		if (!collecting || !builder) continue;
		const groupMatch = line.match(/^### (.+)$/);
		if (groupMatch) {
			builder.current = { title: groupMatch[1].trim(), raws: [] };
			builder.groups.push(builder.current);
			continue;
		}
		// The ledger wraps long bullets across lines (the prettier
		// continuation indent): a two-space indented line continues
		// the bullet above it, so the entry text the UI serves is the
		// joined paragraph, never the truncated first line.
		if (/^ {2,}\S/.test(line)) {
			const raws = builder.current?.raws;
			if (raws && raws.length > 0) {
				raws[raws.length - 1] += ` ${line.trim()}`;
			}
			continue;
		}
		const bulletMatch = line.match(/^- (.+)$/);
		if (bulletMatch) {
			if (GPG_RITUAL_BULLET.test(bulletMatch[1])) continue;
			if (!builder.current) {
				builder.current = { title: '', raws: [] };
				builder.groups.push(builder.current);
			}
			builder.current.raws.push(bulletMatch[1]);
		}
	}
	finalize(builder, sections);
	return sections;
}

/**
 * Extract the section the ledger records for `version` (a leading `v`
 * is accepted and dropped). Returns null when the ledger holds no such
 * section, and equally when the recorded section dissolves into ritual
 * bullets alone (the filter empties every group) - both render the
 * honest empty state instead of inventing content or shipping a shell.
 */
export function extractChangelogSection(
	markdown: string,
	version: string
): ChangelogSection | null {
	const wanted = version.trim().replace(/^v/, '');
	if (!wanted) return null;
	return extractChangelogHistory(markdown).find((section) => section.version === wanted) ?? null;
}
