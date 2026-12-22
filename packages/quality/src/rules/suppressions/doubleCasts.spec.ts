import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { noDoubleCast } from "#rules/suppressions/noDoubleCast.ts";
import { ruleCases } from "#test/ruleCases.ts";
import { assertThat } from "#testing/assertThat.ts";

const repository = ruleCases.repository();

for (const [expression, bridge] of [
	["value as unknown as Target", "unknown"],
	["value as any as Target", "any"],
	["value as never as Target", "never"],
	["(value as unknown) as Target", "unknown"],
	["<Target>(<unknown>value)", "unknown"],
	["<Target>(value as any)", "any"],
	["(<unknown>value) as Target", "unknown"],
] as const) {
	ruleCases.it(
		`suppressions/no-double-cast reports ${expression} as a cast through ${bridge}, at its line`,
		[repository.has({ content: `declare const value: string;\nexport const a = ${expression};\n`, path: "src/a.ts" })],
		function* ({ check, locations, messages }) {
			yield* check(noDoubleCast);

			yield* outcomes([
				["locations", () => locations(), ["src/a.ts:2"]],
				[
					"messages",
					() => messages(),
					[
						`Casts through "${bridge}" to reach a type the value does not have. Narrow the value with Predicate.hasProperty, or add the field to its Schema and decode it.`,
					],
				],
			]);
		},
	);
}

ruleCases.it(
	"suppressions/no-double-cast reports each double cast of a chain at the line it starts",
	[
		repository.has({
			content: "declare const value: string;\nexport const a = (\n\tvalue as unknown as First\n) as unknown as Second;\n",
			path: "src/a.ts",
		}),
	],
	function* ({ check, locations }) {
		yield* check(noDoubleCast);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(["src/a.ts:2", "src/a.ts:3"]));
	},
);

for (const expression of [
	"value as unknown",
	"value as Target",
	"value as const",
	"value as Wide as Narrow",
	"(value as unknown) satisfies unknown",
]) {
	ruleCases.it(
		`suppressions/no-double-cast accepts ${expression}`,
		[repository.has({ content: `declare const value: string;\nexport const a = ${expression};\n`, path: "src/a.ts" })],
		function* ({ check }) {
			yield* assertThat(yield* check(noDoubleCast), (actual) => actual.toEqual([]));
		},
	);
}
