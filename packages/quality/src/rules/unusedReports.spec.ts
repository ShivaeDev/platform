import { repositoryStory } from "#test/repositoryStory.ts";
import { unusedToolConfiguration } from "#test/unusedToolConfiguration.ts";
import { assertThat } from "#testing/assertThat.ts";

repositoryStory.it(
	"quality rejects a knip run that exits successfully without a report and preserves its stderr",
	unusedToolConfiguration('process.stderr.write("The test config stopped analysis.\\n"); process.exit(0);'),
	function* ({ runs, stdout }) {
		const answer = yield* runs("lint");

		yield* assertThat(answer.outcome, (actual) => actual.toBe("rejected"));
		yield* assertThat(yield* stdout(), (actual) => actual.toMatch(/knip exited 0 without a valid report:.*The test config stopped analysis\./su));
	},
);
