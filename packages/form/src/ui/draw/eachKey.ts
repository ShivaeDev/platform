import { Predicate } from "effect";
import type { View } from "effect/ui";
import type { Drawing, Options } from "#ui/draw/Drawing.ts";
import { entriesField } from "#ui/draw/entriesField.ts";
import { type Controls, isOffered, isOptions, wordFor } from "#ui/draw/given.ts";
import type { ViewMessage } from "#ui/draw/ViewMessage.ts";
import { entryKey } from "#ui/schema/entryRows.ts";
import type { Group, Plan } from "#ui/schema/Plan.ts";
import { valuesIn } from "#ui/schema/valuesIn.ts";

// What an app writes after the keys of a table is what the field of one value takes after its label, and the key's word is that label.
type After = readonly unknown[];
type Draws = (label: string, ...after: After) => View.Content<ViewMessage> | null;

function isDraws(control: unknown): control is Draws {
	return Predicate.isFunction(control);
}

function lookAt(value: Plan | undefined, [given]: After): number {
	switch (value?.kind) {
		case "rows":
			return 2;
		case "group":
		case "cases":
		case "choice":
		case "many":
			return 1;
		default:
			return isOffered(given) || (value?.kind === "flag" && value.nullable) ? 1 : 0;
	}
}

function apart(value: Plan | undefined, after: After): readonly [After, Pick<Options, "hint" | "label">] {
	const at = lookAt(value, after);
	const found = after[at];
	if (!isOptions(found)) {
		return [after, {}];
	}
	const { hint, label, ...look } = found;
	return [after.with(at, look), { hint, ...(label === "hidden" && { label }) }];
}

// The field of each key that the page or the schema names, called by its word. A schema that lists its keys has a field for each, and another one
// keeps them as rows.
export function eachKey(drawing: Drawing, path: string, plan: Plan, controls: (drawing: Drawing, group: Group, prefix: string) => Controls) {
	const inRows = plan.kind === "rows" ? plan.table?.named : undefined;
	const named = inRows?.kind === "group" ? inRows.fields : [];
	const fields = plan.kind === "group" ? plan.fields : named;
	return (label: string, keys: unknown, ...after: After) => {
		const [each, options] = apart(fields.at(-1)?.[1], after);
		const offered = isOffered(keys) ? keys : fields.map(([name]) => [name, wordFor(valuesIn(keys) ?? {}, name)] as const);
		return entriesField(drawing, { label, options, path, plan }, offered, (inTable, key, word) => {
			const [prefix, name] = plan.kind === "group" ? [`${path}.`, String(key)] : [`${path}.${entryKey(key)}.`, "value"];
			const field = controls({ ...inTable, entry: prefix + name }, fields, prefix)[name];
			return isDraws(field) ? field(word, ...each) : null;
		});
	};
}
