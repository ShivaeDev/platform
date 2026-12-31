import { Effect, Schema, SchemaIssue } from "effect";
import { BELONGS, keeperColumns, markedColumns, OWNER } from "#markedColumns.ts";

// The types ask for the same. A filter that gets here without naming anybody was built past them, and would reach everybody's rows.
export function checkWhose(fields: Schema.Struct.Fields) {
	const owners = markedColumns(fields, OWNER);
	const parents = markedColumns(fields, BELONGS);
	const [keeper] = keeperColumns(fields);
	return (filter: Readonly<Record<string, unknown>>) => {
		const lost = [...owners, ...parents].find((column) => Object.hasOwn(filter, column) && filter[column] === undefined);
		const named = owners.some((column) => Object.hasOwn(filter, column)) || parents.some((column) => (filter[column] ?? null) !== null);
		const missing = lost ?? (named ? undefined : keeper);
		if (missing === undefined) {
			return Effect.void;
		}
		const issue = new SchemaIssue.MissingKey({ messageMissingKey: "say whose rows, or anyone" });
		return Effect.fail(new Schema.SchemaError(new SchemaIssue.Pointer(["where", missing], issue)));
	};
}
