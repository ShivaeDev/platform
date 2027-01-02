import { Equal } from "effect";
import { entryKey } from "#ui/schema/entryRows.ts";
import type { Common, RowsPlan, Values } from "#ui/schema/Plan.ts";
import { keyIn, outward } from "#ui/schema/records.ts";
import { KEY, keyOf, type RowDraft, rowsIn } from "#ui/schema/rows.ts";
import { valuesIn } from "#ui/schema/valuesIn.ts";

export function touchedIn(typed: Values, path: string): ReadonlySet<string> {
	const inside = Object.keys(typed).filter((at) => at.startsWith(`${path}.`));
	return new Set(inside.map((at) => at.slice(path.length + 1).split(".")[0] ?? ""));
}

function isFilled(rows: readonly RowDraft[]): boolean {
	return rows.length === 0 || rows.some(({ filled }) => filled);
}

// Each key of a table is a field of its own, so what somebody else did to one that she left alone goes beside what she did to others. She has her
// rows still as they were when she began.
export function mergedRows(rows: readonly RowDraft[], theirs: readonly unknown[], typed: Values, path: string): readonly RowDraft[] {
	if (isFilled(rows)) {
		return rows;
	}
	const touched = touchedIn(typed, path);
	const now = new Map(theirs.map((row) => [String(keyIn(row)), row]));
	const known = new Set([...rows.map(({ from }) => String(keyIn(from))), ...rowsIn(rows).map((row) => String(typed[`${path}.${keyOf(row)}.key`]))]);
	const mine = rows.flatMap((row): readonly RowDraft[] => {
		if (row.from === undefined || row.gone !== undefined || touched.has(keyOf(row))) {
			return [row];
		}
		const from = now.get(String(keyIn(row.from)));
		return from === undefined ? [row].filter(({ back }) => back) : [{ ...row, from }];
	});
	const added = theirs.filter((row) => !known.has(String(keyIn(row)))).map((from): RowDraft => ({ from, [KEY]: `*${entryKey(keyIn(from))}` }));
	return [...mine, ...added];
}

interface Tables {
	readonly drafts: unknown;
	readonly input: readonly unknown[];
	readonly theirs: unknown;
	readonly typed: Values;
}

export interface Disputed {
	readonly keys: ReadonlySet<string>;
	readonly rows: ReadonlySet<string>;
}

// The keys for which she and somebody else wrote something different, and the rows in which she did. Nothing where the whole table is in question.
export function disputedRows(plan: Common & RowsPlan, path: string, { drafts, input, theirs, typed }: Tables): Disputed | undefined {
	const rows = rowsIn(drafts);
	const held = typed[path];
	if (plan.table === undefined || !Array.isArray(held) || isFilled(held)) {
		return undefined;
	}
	const began: readonly RowDraft[] = held;
	function table(all: unknown): Values {
		return valuesIn(outward(plan, all)) ?? {};
	}
	const touched = new Set([...touchedIn(typed, path), ...began.filter(({ back }) => back).map(keyOf)]);
	const [before, mine, now] = [table(began.flatMap(({ from }) => from ?? [])), table(input), table(theirs)];
	const hers = [
		...began.filter(({ gone }) => gone !== undefined).map((row) => [String(keyIn(row.from)), keyOf(row)] as const),
		...rows
			.flatMap((row, at) => [[keyIn(row.from), keyOf(row)] as const, [keyIn(input[at]), keyOf(row)] as const])
			.flatMap(([key, row]) => (key !== undefined && touched.has(row) ? [[String(key), row] as const] : [])),
	];
	const disputed = hers.filter(([key]) => !(Equal.equals(before[key], now[key]) || Equal.equals(mine[key], now[key])));
	return { keys: new Set(disputed.map(([key]) => key)), rows: new Set(disputed.map(([, row]) => row)) };
}
