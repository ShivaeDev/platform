import { Equal } from "effect";
import type { Group, Values } from "#ui/schema/Plan.ts";
import type { Reading } from "#ui/schema/readPlan.ts";
import { isRows, keyOf, type RowDraft, rowsIn } from "#ui/schema/rows.ts";
import { itemsIn, valuesIn } from "#ui/schema/valuesIn.ts";
import { isInside } from "#ui/state/Drawn.ts";

// The keys of a table that say again what the record held, which are not hers any more, as it is with a field. So is one that she added once it is
// saved, and its row comes from the record then.
export function putBack(
	plan: Group,
	{ drafts, input, wrong }: Reading,
	saved: Values,
	typed: Values,
): readonly (readonly [path: string, from: unknown])[] {
	return plan.flatMap(([name, field]) => {
		if (field.kind !== "rows" || field.table === undefined || !isRows(typed[name])) {
			return [];
		}
		const values = itemsIn(input[name]);
		const held = itemsIn(saved[name]);
		return rowsIn(drafts[name]).flatMap((row, at) => {
			const path = `${name}.${keyOf(row)}`;
			const isAdded = row.from === undefined && held.some((each) => Equal.equals(each, values[at]));
			const isSame =
				isAdded
				|| (row.from === undefined ? path.startsWith(`${name}.=`) && valuesIn(values[at])?.value === undefined : Equal.equals(values[at], row.from));
			return isSame && !Object.keys(wrong).some((each) => isInside(each, path)) ? [[path, isAdded ? values[at] : row.from]] : [];
		});
	});
}

export function withFrom(row: RowDraft, from: unknown): RowDraft {
	return from === undefined ? row : { ...row, from };
}

// A page may learn the keys of a table later than the record, and until then it shows nothing of what somebody wrote for them.
export function waitingIn(typed: Values, drafts: Values): readonly string[] {
	return Object.keys(typed).filter((path) => path.includes(".=") && !(path in drafts));
}
