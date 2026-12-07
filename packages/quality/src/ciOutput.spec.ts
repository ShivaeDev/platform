import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { ciEnvironment, vitestProjectsStory } from "#test/vitestProjectsStory.ts";
import { assertThat, withMatchers } from "#testing/assertThat.ts";

vitestProjectsStory.it("in CI, a passing test's diagnostic stays in the output", [ciEnvironment("true")], function* ({ output, runsTests }) {
	yield* runsTests();

	yield* assertThat(yield* output(), (actual) => actual.toContain("diagnostic from a passing test"));
});

vitestProjectsStory.it(
	"outside CI, the output reports the passing test but hides its diagnostic",
	[ciEnvironment("")],
	function* ({ output, runsTests }) {
		yield* runsTests();

		yield* withMatchers((expect) =>
			outcomes([
				["diagnostic", () => output(), expect.not.stringContaining("diagnostic from a passing test")],
				["result", () => output(), expect.stringContaining("1 passed")],
			]),
		);
	},
);
