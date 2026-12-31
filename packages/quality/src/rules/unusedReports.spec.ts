import { expect } from "vitest";
import { repositoryStory } from "#test/repositoryStory.ts";
import { unusedToolConfiguration } from "#test/unusedToolConfiguration.ts";

repositoryStory.it(
	"quality rejects a knip run that exits successfully without a report and preserves its stderr",
	unusedToolConfiguration('process.stderr.write("The test config stopped analysis.\\n"); process.exit(0);'),
	function* ({ runs, stdout }) {
		const answer = yield* runs("lint");

		expect(answer.outcome).toBe("rejected");
		expect(yield* stdout()).toMatch(/knip exited 0 without a valid report:.*The test config stopped analysis\./su);
	},
);
