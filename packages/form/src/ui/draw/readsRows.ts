import { Equal } from "effect";
import type { Drawing } from "#ui/draw/Drawing.ts";
import type { Rows } from "#ui/draw/rowsField.ts";
import type { Values } from "#ui/schema/Plan.ts";
import { keyOf, rowsIn } from "#ui/schema/rows.ts";
import { itemsIn, valuesIn } from "#ui/schema/valuesIn.ts";

// What somebody else's list says, with each row that is not one of hers, so that she knows whose to save. The rows on the screen know the words of
// a field.
export function readsRows({ drawn, form }: Drawing, path: string, { one, plan }: Rows) {
	const { row } = plan;
	const keys = rowsIn(form.draftAt(path)).map(keyOf);
	function theirWords(values: Values): string {
		const fields = row.kind === "cases" ? [row.tag, ...(row.cases.get(String(values[row.tag])) ?? []).map(([name]) => name)] : Object.keys(values);
		const words = fields.map((name) => {
			const reads = keys.map((key) => drawn.reads.get(`${path}.${key}.${name}`)).find((found) => found !== undefined);
			const value = values[name] ?? "";
			return value === "" ? "" : (reads?.(value) ?? "");
		});
		return words.filter((each) => each !== "").join(", ");
	}
	return (value: unknown) => {
		const theirs = itemsIn(value);
		const mine = itemsIn(form.valueAt(path, plan));
		const others = theirs.flatMap((each, at) =>
			mine.some((hers) => Equal.equals(hers, each)) ? [] : [`${one} ${at + 1}: ${theirWords(valuesIn(each) ?? {})}`],
		);
		return [theirs.length === 1 ? "1 row" : `${theirs.length} rows`, ...others].join("\n");
	};
}
