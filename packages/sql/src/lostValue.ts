import { Schema, SchemaIssue } from "effect";

// The types refuse it too. A value that got lost on the way would otherwise reach more rows, not fewer.
export function lostValue(key: string) {
	const issue = new SchemaIssue.InvalidValue({ message: "undefined selects nothing; leave the entry out to filter by something else" });
	return new Schema.SchemaError(new SchemaIssue.Pointer(["where", key], issue));
}
