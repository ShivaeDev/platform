import { Equal } from "effect";
import type { Drawing } from "#ui/draw/Drawing.ts";
import type { Offered } from "#ui/draw/Offered.ts";
import { wordsAt } from "#ui/draw/wordsAt.ts";
import { entryKey } from "#ui/schema/entryRows.ts";
import type { Common, RowsPlan } from "#ui/schema/Plan.ts";
import { keyIn } from "#ui/schema/records.ts";
import { itemsIn, valuesIn } from "#ui/schema/valuesIn.ts";

interface Entries {
	readonly keys: Offered;
	readonly plan: Common & RowsPlan;
}

// What somebody else's table says, with each key for which it says something else than hers.
export function readsTable(drawing: Drawing, path: string, { keys, plan }: Entries) {
	function held(rows: unknown, key: unknown): unknown {
		return valuesIn(itemsIn(rows).find((row) => Equal.equals(keyIn(row), key)))?.value;
	}
	return (theirs: unknown) => {
		const mine = drawing.form.valueAt(path, plan);
		const disputed = drawing.form.disputedAt(path);
		return keys
			.filter(([key]) => disputed?.keys.has(String(key)) ?? !Equal.equals(held(theirs, key), held(mine, key)))
			.map(([key, word]) => `${word}: ${wordsAt(drawing.drawn, `${path}.${entryKey(key)}.value`, held(theirs, key)) || "nothing"}`)
			.join("\n");
	};
}
