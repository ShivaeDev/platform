import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

const UNTYPED_PARSER = { content: "export function parse(text: string): any {\n\treturn JSON.parse(text);\n}\n", path: "src/parse.ts" };

repositoryStory.it(
	"quality lint rejects a lint finding at its line with Biome's message, and an unformatted file with the command that repairs it",
	[qualityInstalled(), repositoryHas(UNTYPED_PARSER, { content: "export const b = 1\n", path: "src/b.ts" })],
	function* ({ outcome, runs, stdout }) {
		yield* runs("lint");

		yield* withMatchers((expect) =>
			outcomes([
				["exit", () => outcome(), "rejected"],
				[
					"lint finding",
					() => stdout(),
					expect.stringContaining("error biome/lint/suspicious/noExplicitAny (1)\n  src/parse.ts:1  Unexpected any. Specify a different type."),
				],
				[
					"format finding",
					() => stdout(),
					expect.stringContaining("error biome/format (1)\n  src/b.ts  Is not formatted. Run `quality fix src/b.ts`."),
				],
			]),
		);
	},
	CLI_TIMEOUT,
);

repositoryStory.it(
	"quality lint asks for a root Biome config that extends the shared preset",
	[qualityInstalled(), repositoryHas(UNTYPED_PARSER, { content: '{ "extends": [] }\n', path: "biome.json" })],
	function* ({ outcome, runs, stdout }) {
		yield* runs("lint");

		yield* withMatchers((expect) =>
			outcomes([
				["exit", () => outcome(), "rejected"],
				[
					"report",
					() => stdout(),
					expect.stringContaining('error biome/preset (1)\n  biome.json  Extend "@shivaedev/quality/biome/preset.json" from the root Biome config.'),
				],
			]),
		);
	},
	CLI_TIMEOUT,
);
