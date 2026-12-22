import { Option } from "effect";
import { expect, it } from "vitest";
import { rejectedField } from "#rejectedField.ts";
import { Conflict } from "#taxonomy.ts";

it("reads the field and message of a tagged rejection, as an instance or as JSON, and of nothing else", () => {
	const rejection = { field: "name", message: "Name is taken" };

	expect(
		[new Conflict(rejection), { _tag: "Conflict", ...rejection }, rejection, { _tag: "Invalid", field: "name" }, null].map(rejectedField),
	).toStrictEqual([Option.some(rejection), Option.some(rejection), Option.none(), Option.none(), Option.none()]);
});
