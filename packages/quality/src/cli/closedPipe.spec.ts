import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { repositoryStory } from "#test/repositoryStory.ts";

repositoryStory.it(
	"quality piped into a command that has already exited, such as head, passes without an error",
	[],
	function* ({ outcome, pipesToClosedReader, stderr }) {
		yield* pipesToClosedReader("--help");

		yield* outcomes([
			["error output", () => stderr(), ""],
			["exit", () => outcome(), "passed"],
		]);
	},
);
