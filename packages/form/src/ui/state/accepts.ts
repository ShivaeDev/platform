import { Result, Schema, SchemaParser } from "effect";
import { formatIssue } from "#formatIssue.ts";
import type { Values } from "#ui/schema/Plan.ts";
import type { Wrong } from "#ui/schema/readPlan.ts";

// The checks of the whole command, such as one that compares two fields.
export function accepts(payload: Schema.Top): (input: Values) => Wrong {
	const decode = SchemaParser.decodeUnknownResult(Schema.make<Schema.Codec<unknown>>(Schema.toType(payload).ast));
	return (input) => {
		const result = decode(input, { errors: "all" });
		return Result.isSuccess(result)
			? {}
			: Object.fromEntries(formatIssue(result.failure).issues.map(({ message, path }) => [(path ?? []).map(String).join("."), message]));
	};
}
