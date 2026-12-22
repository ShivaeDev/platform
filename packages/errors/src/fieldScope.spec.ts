import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { fieldScope } from "#test/fieldScope.ts";

fieldScope.it(
	"a name that is private in an RPC's success and public in its error is refused at registration with both places, wherever the public one is",
	[],
	function* ({ register }) {
		yield* outcomes([
			[
				"on the wire",
				() => register("publicEncoded"),
				{ conflicts: [{ field: "state", publicSchema: "Read.error.encoded.state", sensitiveSchema: "Read.success.state" }] },
			],
			[
				"on the wire of both",
				() => register("bothEncoded"),
				{ conflicts: [{ field: "wireState", publicSchema: "Read.error.encoded.wireState", sensitiveSchema: "Read.success.encoded.wireState" }] },
			],
			[
				"on the wire of a nested object",
				() => register("nestedEncoded"),
				{ conflicts: [{ field: "state", publicSchema: "Read.error.details.encoded.state", sensitiveSchema: "Read.success.state" }] },
			],
			[
				"as any key of a record",
				() => register("keyed"),
				{ conflicts: [{ field: "state", publicSchema: "Read.error.details[state]", sensitiveSchema: "Read.success.state" }] },
			],
			[
				"in a middleware's error",
				() => register("middleware"),
				{ conflicts: [{ field: "state", publicSchema: "Read.middleware[0].error.state", sensitiveSchema: "Read.success.state" }] },
			],
		]);
	},
);

fieldScope.it("every conflict of a group is in one failure whose message names both places and the way out", [], function* ({ register }) {
	const registration = yield* register("multipleRpcs");

	const conflicts = [
		{ field: "category", publicSchema: "Read.error.details.category", sensitiveSchema: "Read.success.category" },
		{ field: "location", publicSchema: "Read.error.details.location", sensitiveSchema: "Read.success.location" },
		{ field: "state", publicSchema: "Read.error.state", sensitiveSchema: "Read.success.state" },
		{ field: "wireState", publicSchema: "Other.error.encoded.wireState", sensitiveSchema: "Other.success.encoded.wireState" },
	];
	expect(registration).toStrictEqual({
		conflicts,
		message: conflicts
			.map(
				({ field, publicSchema, sensitiveSchema }) =>
					`Sensitive field "${field}" in schema ${sensitiveSchema} conflicts with public field in schema ${publicSchema}; RPC diagnostics cannot distinguish these fields. Use distinct field names or mark both fields sensitive.`,
			)
			.join("\n"),
	});
});

fieldScope.it("names that never meet, are private everywhere or are listed by the application register", [], function* ({ register }) {
	yield* outcomes([
		["different names on the wire", () => register("distinct"), "accepted"],
		["private in both", () => register("bothSensitive"), "accepted"],
		["public in both", () => register("publicOnly"), "accepted"],
		["listed by the application", () => register("threeConflicts", ["state", "location", "category"]), "accepted"],
	]);
});

fieldScope.it(
	"an RPC whose payload hides state registers when its success showing state is generated, and is refused when that success is declared",
	[],
	function* ({ registerPrivatePayload }) {
		yield* outcomes([
			["generated success", () => registerPrivatePayload("generated"), "accepted"],
			[
				"declared success",
				() => registerPrivatePayload("declared"),
				{ conflicts: [{ field: "state", publicSchema: "Read.success.state", sensitiveSchema: "Read.payload.state" }] },
			],
		]);
	},
);

fieldScope.it(
	"a generated or streamed success that marks state registers beside a payload that shows it, and masks state and not day",
	[],
	function* ({ carriedMasks }) {
		yield* outcomes([
			[
				"generated",
				() => carriedMasks("a generated success that holds Visit under mutable keys in an object and in an array", ["state", "day"]),
				["state"],
			],
			["streamed", () => carriedMasks("a stream of Visit", ["state", "day"]), ["state"]],
		]);
	},
);

fieldScope.it("a success masks the names it marks, however it holds them, and leaves the others readable", [], function* ({ maskedNames }) {
	yield* outcomes([
		["a secret or null", () => maskedNames("a Redacted refresh beside null", ["refresh", "scope"]), ["refresh"]],
		[
			"a private object that repeats a public name",
			() => maskedNames("a sensitive output whose state shares its name with a public state", ["output", "state"]),
			["output"],
		],
		[
			"the same in an optional answer",
			() => maskedNames("an optional answer with a sensitive output whose state shares its name with a public state", ["output", "state"]),
			["output"],
		],
		[
			"a secret in a Schema that holds itself",
			() => maskedNames("a folder of folders with a Redacted key", ["children", "key", "name", "outline"]),
			["key"],
		],
	]);
});
