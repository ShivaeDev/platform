import { Effect, Schema, SchemaIssue } from "effect";
import { keeperColumns, markedColumns, OWNER, SHARED } from "#markedColumns.ts";

// The types ask for the same. A filter that gets here without naming anybody was built past them, and would reach everybody's rows.
export function checkWhose(fields: Schema.Struct.Fields) {
	const owners = markedColumns(fields, OWNER);
	const parents = markedColumns(fields, SHARED);
	const [keeper] = keeperColumns(fields);
	return (filter: Readonly<Record<string, unknown>>) => {
		const named = owners.some((column) => Object.hasOwn(filter, column)) || parents.some((column) => (filter[column] ?? null) !== null);
		if (named || keeper === undefined) {
			return Effect.void;
		}
		const issue = new SchemaIssue.MissingKey({ messageMissingKey: "say whose rows, or anyone" });
		return Effect.fail(new Schema.SchemaError(new SchemaIssue.Pointer(["where", keeper], issue)));
	};
}
