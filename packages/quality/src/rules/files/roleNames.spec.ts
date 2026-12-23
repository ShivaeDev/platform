import { namedAfterExport } from "#rules/files/namedAfterExport.ts";
import { programmaticEntries } from "#test/programmaticEntries.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

ruleStory.it(
	"files/named-after-export accepts bundled main and preload roles while checking ordinary modules",
	[programmaticEntries()],
	function* ({ check, locations }) {
		yield* check(namedAfterExport);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(["apps/desktop/src/abandoned.ts", "apps/desktop/src/unshipped.ts"]));
	},
);

ruleStory.it(
	"files/named-after-export accepts the configuration file that dependency-cruiser finds by its name",
	[repositoryHas({ content: "const configuration = {}; export default configuration;", path: ".dependency-cruiser.ts" })],
	function* ({ check }) {
		yield* assertThat(yield* check(namedAfterExport), (actual) => actual.toEqual([]));
	},
);
