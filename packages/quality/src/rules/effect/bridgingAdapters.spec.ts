import { adapterModules, BRIDGES, reportedFiles } from "#test/adapterBridgeFiles.ts";
import { effectResolves } from "#test/effectPolicyFiles.ts";
import { qualityInstalled, repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { assertThat } from "#testing/assertThat.ts";

ruleStory.it(
	"effect/adapter-bridges reports exactly the adapters/ modules and service folders that use nothing forbidden elsewhere, and no other rule reports a module that needs its place there",
	[qualityInstalled(), effectResolves(), repositoryHas(...adapterModules)],
	function* ({ gate, gateReports }) {
		yield* gate();

		yield* assertThat(reportedFiles(yield* gateReports("effect/adapter-bridges")), (actual) =>
			actual.toEqual([
				"src/adapters/browserTargets.ts",
				"src/adapters/labels/label.ts",
				"src/adapters/labels/service.ts",
				"src/adapters/matchAdminRoute.ts",
				"src/adapters/retries.ts",
				"src/adapters/stamp.ts",
			]),
		);
		yield* assertThat(
			[yield* gateReports("effect/"), yield* gateReports("biome/plugin"), yield* gateReports("suppressions/")].join("\n"),
			(actual) => {
				for (const path of Object.keys(BRIDGES)) {
					actual.not.toContain(path);
				}
			},
		);
	},
	CLI_TIMEOUT,
);
