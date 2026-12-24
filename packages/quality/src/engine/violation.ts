import type { Finding } from "#rule.ts";

export interface Violation extends Finding {
	readonly deep?: true;
	readonly rule: string;
}

export function keyOf(rule: string, file: string): string {
	return `${rule}\u0000${file}`;
}

export function byLocation(left: Violation, right: Violation): number {
	return left.rule.localeCompare(right.rule) || left.file.localeCompare(right.file) || (left.line ?? 0) - (right.line ?? 0);
}

export function groupBy<TItem>(items: readonly TItem[], key: (item: TItem) => string): ReadonlyMap<string, readonly TItem[]> {
	const groups = new Map<string, TItem[]>();
	for (const item of items) {
		const group = groups.get(key(item));
		if (group === undefined) {
			groups.set(key(item), [item]);
		} else {
			group.push(item);
		}
	}
	return groups;
}

export interface RuleIndex {
	readonly families: ReadonlySet<string>;
	readonly known: ReadonlySet<string>;
	readonly skipped: ReadonlySet<string>;
	readonly skippedHalves: ReadonlySet<string>;
	readonly split: ReadonlySet<string>;
	readonly unregistrable: ReadonlySet<string>;
}

export function covers(name: string, rule: string): boolean {
	return rule === name || rule.startsWith(`${name}/`);
}

function ownerOf(index: RuleIndex, rule: string): string {
	return [...index.families].find((family) => covers(family, rule)) ?? rule;
}

export function isKnown(index: RuleIndex, rule: string): boolean {
	return index.known.has(ownerOf(index, rule));
}

export function unknownRules(index: RuleIndex, ids: readonly string[]): readonly string[] {
	return ids.filter((id) => !isKnown(index, id)).map((id) => `${id}: no built-in or local rule has this id.`);
}

export function skipped(index: RuleIndex, rule: string): boolean {
	return index.skipped.has(ownerOf(index, rule));
}

export function halfSkipped(index: RuleIndex, rule: string): boolean {
	return index.skippedHalves.has(ownerOf(index, rule));
}

export function isSplit(index: RuleIndex, rule: string): boolean {
	return index.split.has(ownerOf(index, rule));
}

export function isFamily(index: RuleIndex, rule: string): boolean {
	return index.families.has(ownerOf(index, rule));
}

export function registrable(index: RuleIndex, rule: string): boolean {
	return !index.unregistrable.has(ownerOf(index, rule));
}

export function unusedEntryProblem(index: RuleIndex, rule: string, unused: string): string {
	return isKnown(index, rule) ? unused : "names no known rule";
}
