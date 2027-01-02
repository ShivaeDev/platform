import { Hash } from "effect";
import { isNamed } from "#ui/schema/entryRows.ts";
import { fieldAt } from "#ui/schema/fieldAt.ts";
import type { Values } from "#ui/schema/Plan.ts";
import { outward } from "#ui/schema/records.ts";
import { itemsIn, valueAt } from "#ui/schema/valuesIn.ts";
import type { FormProps } from "#ui/state/FormProps.ts";
import type { FormRules } from "#ui/state/formRules.ts";

// Of a table whose keys the page names, only those count. The form neither shows nor changes what somebody else has under another key, so it must
// not tell that it changed either.
export function hashAt({ plan }: FormRules, { drawn }: FormProps, values: Values, field: string): number {
	const value = valueAt(values, field);
	const keys = drawn.entries.get(field);
	const [, kind] = fieldAt(plan, field);
	const known = keys === undefined ? value : itemsIn(value).filter((row) => isNamed(keys, row));
	// A database may hand out the keys of a table in another order than it got them, also of one inside a row.
	const sent = kind === undefined ? known : outward(kind, known);
	return Hash.hash(Array.isArray(sent) && kind?.kind === "many" ? new Set(sent) : sent);
}
