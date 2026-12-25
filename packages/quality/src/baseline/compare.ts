import type { BaselineEntry } from "#baseline/format.ts";
import { groupBy, halfSkipped, isKnown, keyOf, type RuleIndex, skipped, type Violation } from "#engine/violation.ts";

export interface Regression {
	readonly count: number;
	readonly entry: BaselineEntry;
}

export interface StaleBaselineEntry {
	readonly entry: BaselineEntry;
	readonly problem: string;
}

export interface BaselineCheck {
	readonly baselined: number;
	readonly kept: readonly Violation[];
	readonly loose: readonly StaleBaselineEntry[];
	readonly regressions: readonly Regression[];
	readonly stale: readonly StaleBaselineEntry[];
}

export function countOf(violations: readonly Violation[]): number {
	return violations.reduce((total, violation) => total + (violation.count ?? 1), 0);
}

export function applyBaseline(violations: readonly Violation[], entries: readonly BaselineEntry[], rules: RuleIndex): BaselineCheck {
	const groups = groupBy(violations, (violation) => keyOf(violation.rule, violation.file));
	const covered = new Set<string>();
	const regressions: Regression[] = [];
	const stale: StaleBaselineEntry[] = [];
	const loose: StaleBaselineEntry[] = [];
	for (const entry of entries.filter((candidate) => !skipped(rules, candidate.rule))) {
		const key = keyOf(entry.rule, entry.file);
		const count = countOf(groups.get(key) ?? []);
		if (count > entry.count) {
			regressions.push({ count, entry });
			continue;
		}
		covered.add(key);
		if (!isKnown(rules, entry.rule)) {
			stale.push({ entry, problem: "names no known rule" });
		} else if (count < entry.count && !halfSkipped(rules, entry.rule)) {
			// Without its deep half, a run sees only some of a rule's findings and cannot tell which debt is gone.
			loose.push({
				entry,
				problem: count === 0 ? "has no violations left" : `allows more than is left: ${count} against ${entry.count} baselined`,
			});
		}
	}
	const kept = violations.filter((violation) => !covered.has(keyOf(violation.rule, violation.file)));
	return { baselined: violations.length - kept.length, kept, loose, regressions, stale };
}
