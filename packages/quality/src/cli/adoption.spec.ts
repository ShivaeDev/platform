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
