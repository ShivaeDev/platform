import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { biomeStory } from "#test/biomeStory.ts";
import { withMatchers } from "#testing/assertThat.ts";

biomeStory.it(
	"the preset runs every rule Biome recommends at error, apart from the rules its declarations weaken",
	[],
	function* ({ listsRecommendedRules, presetBelowError }) {
		yield* withMatchers((expect) =>
			outcomes([
				["rules Biome recommends", () => listsRecommendedRules(), expect.arrayContaining(["suspicious/noDebugger"])],
				["recommended rules below error", () => presetBelowError(), []],
			]),
		);
	},
);
