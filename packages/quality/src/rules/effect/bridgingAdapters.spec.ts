import { expect } from "vitest";
import { adapterModules, BRIDGES, reportedFiles } from "#test/adapterBridgeFiles.ts";
import { effectResolves } from "#test/effectPolicyFiles.ts";
import { qualityInstalled, repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";

ruleStory.it(
	"effect/adapter-bridges reports exactly the adapters/ modules and service folders that use nothing forbidden elsewhere, and no other rule reports a module that needs its place there",
	[qualityInstalled(), effectResolves(), repositoryHas(...adapterModules)],
	function* ({ gate, gateReports }) {
		yield* gate();

		expect(reportedFiles(yield* gateReports("effect/adapter-bridges"))).toStrictEqual([
			"src/adapters/browserTargets.ts",
			"src/adapters/labels/label.ts",
			"src/adapters/labels/service.ts",
			"src/adapters/matchAdminRoute.ts",
			"src/adapters/retries.ts",
			"src/adapters/stamp.ts",
		]);
		const others = [yield* gateReports("effect/"), yield* gateReports("biome/plugin"), yield* gateReports("suppressions/")].join("\n");
		expect(Object.keys(BRIDGES).filter((path) => others.includes(path))).toStrictEqual([]);
	},
	CLI_TIMEOUT,
);
