import { namedAfterExport } from "#rules/files/namedAfterExport.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

ruleStory.it(
	"files/named-after-export accepts the configuration file that dependency-cruiser finds by its name",
	[repositoryHas({ content: "const configuration = {}; export default configuration;", path: ".dependency-cruiser.ts" })],
	function* ({ check }) {
		yield* assertThat(yield* check(namedAfterExport), (actual) => actual.toEqual([]));
	},
);

ruleStory.it(
	"files/named-after-export accepts a file that the configuration names in entries",
	[repositoryHas({ content: "export const bridge = { version: () => 1 };", path: "src/preload.ts" })],
	function* ({ check }) {
		yield* assertThat(yield* check(namedAfterExport), (actual) => actual.toMatchObject([{ file: "src/preload.ts" }]));
		yield* assertThat(yield* check(namedAfterExport, undefined, ".", ["src/preload.ts"]), (actual) => actual.toEqual([]));
	},
);
