import type { RuleIndex, Violation } from "#engine/violation.ts";

export function violation(fields: Partial<Violation> & Pick<Violation, "file" | "rule">): Violation {
	return {
		message: `${fields.rule} in ${fields.file}`,
		...fields,
	};
}

export function knownRules(
	ids: readonly string[],
	more: {
		readonly families?: readonly string[];
		readonly skipped?: readonly string[];
		readonly skippedHalves?: readonly string[];
		readonly split?: readonly string[];
		readonly unregistrable?: readonly string[];
	} = {},
): RuleIndex {
	return {
		families: new Set(more.families),
		known: new Set(ids),
		skipped: new Set(more.skipped),
		skippedHalves: new Set(more.skippedHalves),
		split: new Set(more.split),
		unregistrable: new Set(more.unregistrable),
	};
}
