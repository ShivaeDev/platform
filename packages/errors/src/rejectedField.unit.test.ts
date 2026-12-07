import { Option } from "effect";
import { expect, it } from "vitest";
import { rejectedField } from "#rejectedField.ts";
import { Conflict } from "#taxonomy.ts";

it("extracts a field rejection from an error instance", () => {
	expect(rejectedField(new Conflict({ field: "name", message: "Name is taken" }))).toStrictEqual(
		Option.some({ field: "name", message: "Name is taken" }),
	);
});

it("extracts a field rejection from tagged JSON", () => {
	expect(rejectedField({ _tag: "Conflict", field: "name", message: "Encoded" })).toStrictEqual(Option.some({ field: "name", message: "Encoded" }));
});

it.each([
	{ field: "title", message: "Untagged" },
	{ _tag: 1, field: "title", message: "Numeric tag" },
	{ _tag: "Invalid", field: 1, message: "Numeric field" },
	{ _tag: "Invalid", field: "title" },
	null,
])("rejects malformed field rejections: %j", (value) => {
	expect(rejectedField(value)).toStrictEqual(Option.none());
});
