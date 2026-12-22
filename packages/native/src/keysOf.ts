import { Schema } from "effect";

// A record whose keys have a shape of their own. What accepts says of a key is the message that names it.
export function keysOf<TValue extends Schema.Top>(value: TValue, accepts: (key: string) => string | undefined) {
	return Schema.Record(Schema.String, value).check(
		Schema.makeFilter((record) =>
			Object.keys(record).flatMap((key) => {
				const problem = accepts(key);
				return problem === undefined ? [] : [{ issue: problem, path: [key] }];
			}),
		),
	);
}
