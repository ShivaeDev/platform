import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { committed, qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";

repositoryStory.it(
	"quality piped into a command that has already exited, such as head, passes without an error",
	[qualityInstalled(), repositoryHas({ content: "# App\n", path: "README.md" }), committed()],
	function* ({ outcome, pipesToClosedReader, stderr }) {
		yield* pipesToClosedReader("hooks", "install");

		yield* outcomes([
			["error output", () => stderr(), ""],
			["exit", () => outcome(), "passed"],
		]);
	},
);
