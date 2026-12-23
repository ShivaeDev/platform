import { qualityInstalled, repositoryHas as repositoryContains, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { assertThat } from "#testing/assertThat.ts";

const WITHOUT_EXCEPTIONS = ["code/unused", "effect/adapter-imports", "effect/boundary", "effect/failure-honesty", "effect/service-parameters"];

repositoryStory.it(
	`quality lint refuses a config exception for ${WITHOUT_EXCEPTIONS.join(", ")}, and still reports what it names`,
	[
		qualityInstalled(),
		repositoryContains(
			{ content: "export const BRIDGE = async () => 1;\n", path: "src/bridge.ts" },
			{
				content: `export default { exceptions: [{ files: ["src/bridge.ts"], reason: "An old bridge.", rules: ${JSON.stringify(WITHOUT_EXCEPTIONS)} }] };\n`,
				path: "quality.config.ts",
			},
		),
	],
	function* ({ runs, stdout }) {
		yield* runs("lint");

		const report = yield* stdout();
		const refused = [...report.matchAll(/(?<rule>\S+) src\/bridge\.ts names a rule that takes no exceptions/gu)].map(({ groups }) => groups?.rule);
		yield* assertThat(refused, (actual) => actual.toEqual(WITHOUT_EXCEPTIONS));
		yield* assertThat(report, (actual) => actual.toContain("src/bridge.ts:1  Uses async arrow."));
	},
	CLI_TIMEOUT,
);
