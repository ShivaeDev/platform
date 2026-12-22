import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { adoption, newRuleDebt } from "#test/adoption.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { assertThat, withMatchers } from "#testing/assertThat.ts";

adoption.it(
	"recording a new rule's findings through the baseline script records them and makes the gate pass",
	[newRuleDebt],
	function* ({ gate, recordedDebt, recordsThroughBaselineScript }) {
		yield* assertThat(yield* gate(), (actual) => actual.toBe("rejected"));

		yield* recordsThroughBaselineScript("comments/no-todo");

		yield* withMatchers((expect) =>
			outcomes([
				["gate", () => gate(), "passed"],
				["recorded debt", () => recordedDebt(), expect.stringContaining('"rule":"comments/no-todo","count":1')],
			]),
		);
	},
	CLI_TIMEOUT,
);

for (const [rule, explanation] of [
	[
		"tests/grouped-outcomes",
		"Consecutive assertions stop on the first failure; outcomes constructs rows eagerly, then lazily invokes each readout callback in row order before the grouped assertion. Rewrite these stories by hand to review that change in evaluation and failure order.",
	],
	["react/jsx-conditionals", "Repair its findings by hand."],
] as const) {
	adoption.it(
		`fixing ${rule} is refused as invalid and asks for repair by hand`,
		[],
		function* ({ fix, outcome, stderr }) {
			yield* fix(rule);

			yield* withMatchers((expect) =>
				outcomes([
					["error", () => stderr(), expect.stringContaining(`No safe mechanical fix for ${rule}. ${explanation}`)],
					["fix", () => outcome(), "invalid"],
				]),
			);
		},
		CLI_TIMEOUT,
	);
}
