import { countOf } from "#baseline/compare.ts";
import type { BaselineEntry } from "#baseline/format.ts";
import { covers, groupBy, isKnown, keyOf, type RuleIndex, type Violation } from "#engine/violation.ts";

export interface Adoption {
	readonly added: number;
	readonly entries: readonly BaselineEntry[];
	readonly replaced: number;
}

export interface Pruned {
	readonly entries: readonly BaselineEntry[];
	readonly lowered: number;
	readonly moved: number;
	readonly removed: number;
}

function record(violations: readonly Violation[]): readonly BaselineEntry[] {
	return [...groupBy(violations, (violation) => keyOf(violation.rule, violation.file)).values()].flatMap((group) => {
		const first = group[0];
		if (first === undefined) {
			return [];
		}
		const count = countOf(group);
		return count > 0 ? [{ count, file: first.file, rule: first.rule }] : [];
	});
}

export function adopt(existing: readonly BaselineEntry[], rules: readonly string[], violations: readonly Violation[]): Adoption {
	function named(rule: string): boolean {
		return rules.length === 0 || rules.some((name) => covers(name, rule));
	}
	const kept = existing.filter((entry) => !named(entry.rule));
	const adopted = violations.filter((violation) => named(violation.rule));
	const added = record(adopted);
	return { added: added.length, entries: [...kept, ...added], replaced: existing.length - kept.length };
}

function destination(
	before: BaselineEntry,
	current: ReadonlyMap<string, BaselineEntry>,
	moves: ReadonlyMap<string, string>,
	taken: ReadonlySet<string>,
) {
	const to = moves.get(before.file);
	const key = to === undefined ? undefined : keyOf(before.rule, to);
	return key === undefined || taken.has(key) ? undefined : current.get(key);
}

export function prune(
	existing: readonly BaselineEntry[],
	violations: readonly Violation[],
	index: RuleIndex,
	moves: ReadonlyMap<string, string> = new Map(),
): Pruned {
	const current = new Map(record(violations).map((entry) => [keyOf(entry.rule, entry.file), entry]));
	const taken = new Set(existing.map((entry) => keyOf(entry.rule, entry.file)));
	const kept = existing.flatMap((before) => {
		const now = current.get(keyOf(before.rule, before.file)) ?? destination(before, current, moves, taken);
		return now === undefined || !isKnown(index, before.rule) ? [] : [{ after: { ...now, count: Math.min(before.count, now.count) }, before }];
	});
	return {
		entries: kept.map(({ after }) => after),
		lowered: kept.filter(({ after, before }) => after.count < before.count).length,
		moved: kept.filter(({ after, before }) => after.file !== before.file).length,
		removed: existing.length - kept.length,
	};
}
