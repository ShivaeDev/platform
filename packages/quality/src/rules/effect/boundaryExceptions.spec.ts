import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { qualityInstalled, repositoryHas as repositoryContains, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { assertThat, withMatchers } from "#testing/assertThat.ts";

const WITHOUT_EXCEPTIONS = ["code/unused", "effect/adapter-imports", "effect/boundary", "effect/failure-honesty", "effect/service-parameters"];

repositoryStory.it(
	`quality lint refuses a config exception for ${WITHOUT_EXCEPTIONS.join(", ")}, which take no exceptions`,
	[
		qualityInstalled(),
		repositoryContains(
			{ content: "export const value = 1;\n", path: "src/value.ts" },
			{
				content: `export default { exceptions: [{ files: ["src/value.ts"], reason: "An old bridge.", rules: ${JSON.stringify(WITHOUT_EXCEPTIONS)} }] };\n`,
				path: "quality.config.ts",
			},
		),
	],
	function* ({ runs, stdout }) {
		yield* runs("lint");

		const refused = [...(yield* stdout()).matchAll(/(?<rule>\S+) src\/value\.ts names a rule that takes no exceptions/gu)].map(
			({ groups }) => groups?.rule,
		);
		yield* assertThat(refused.toSorted(), (actual) => actual.toEqual(WITHOUT_EXCEPTIONS));
	},
	CLI_TIMEOUT,
);

repositoryStory.it(
	"quality lint still reports the effect/boundary finding that a refused config exception names",
	[
		qualityInstalled(),
		repositoryContains(
			{ content: "export const BRIDGE = async () => 1;\n", path: "src/bridge.ts" },
			{
				content: 'export default { exceptions: [{ files: ["src/bridge.ts"], reason: "An old bridge.", rules: ["effect/boundary"] }] };\n',
				path: "quality.config.ts",
			},
		),
	],
	function* ({ runs, stdout }) {
		yield* runs("lint");

		yield* assertThat(yield* stdout(), (actual) => actual.toContain("src/bridge.ts:1  Uses async arrow."));
	},
	CLI_TIMEOUT,
);

repositoryStory.it(
	"quality lint keeps the ambient time, randomness, console and process.env bans inside an adapters/ folder",
	[
		qualityInstalled(),
		repositoryContains({
			content: 'export function ambient() {\n\tconsole.log(Date.now(), Math.random(), process.env["MODE"]);\n}\n',
			path: "src/adapters/ambient.ts",
		}),
	],
	function* ({ runs, stdout }) {
		yield* runs("lint");

		yield* withMatchers((expect) =>
			outcomes([
				["console", () => stdout(), expect.stringContaining("console.* is banned")],
				["process.env", () => stdout(), expect.stringContaining("process.env is banned")],
				["randomness", () => stdout(), expect.stringContaining("Ambient randomness is banned")],
				["time", () => stdout(), expect.stringContaining("Ambient time is banned")],
			]),
		);
	},
	CLI_TIMEOUT,
);
