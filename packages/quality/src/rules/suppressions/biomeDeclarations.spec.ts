import { biomeOverrides } from "#rules/suppressions/biomeOverrides.ts";
import { ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

ruleStory.it(
	"suppressions/biome-overrides refuses a declared option: a weakening moves into the config's exceptions",
	[],
	function* ({ optionIssues }) {
		const declared = [
			{ includes: ["src/vitest.ts"], reason: "Vitest reads the fixture's first parameter.", rule: "lint/correctness/noEmptyPattern" },
		];

		yield* assertThat(yield* optionIssues(biomeOverrides, { declared }), (actual) => actual.toEqual(["this rule takes no options"]));
	},
);
