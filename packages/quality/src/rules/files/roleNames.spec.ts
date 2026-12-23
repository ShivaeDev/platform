import { namedAfterExport } from "#rules/files/namedAfterExport.ts";
import { programmaticEntries } from "#test/programmaticEntries.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

ruleStory.it(
	"files/named-after-export accepts the roles main, preload and .dependency-cruiser.ts and still names the ordinary modules beside them",
	[
		programmaticEntries(),
		repositoryHas({ content: "const configuration = {}; export default configuration;", path: "apps/desktop/.dependency-cruiser.ts" }),
	],
	function* ({ check, locations }) {
		yield* check(namedAfterExport);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(["apps/desktop/src/abandoned.ts", "apps/desktop/src/unshipped.ts"]));
	},
);
