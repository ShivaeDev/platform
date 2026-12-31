import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { consumers, failingScenario, missingDependency, packingGitConsumer, undeclaredNames } from "#package-check/test-support/consumers.ts";

consumers.it(
	"starts no Git packing that would still write while a consumer is deleted",
	[packingGitConsumer],
	function* ({ check }) {
		expect(yield* check()).toBeUndefined();
	},
	30_000,
);

consumers.it(
	"fails with the check that fails, and leaves no install behind",
	[failingScenario],
	function* ({ check, remaining }) {
		yield* outcomes([
			["consumer check", () => check(), expect.stringContaining("scenario defect")],
			["remaining installs", () => remaining(), []],
		]);
	},
	30_000,
);

consumers.it(
	"names the consumer that cannot be installed",
	[missingDependency],
	function* ({ check }) {
		expect(yield* check()).toMatch(/--filter \.\/probe .*never-published/su);
	},
	30_000,
);

consumers.it(
	"refuses a package whose declarations name types or values that nothing declares, and says which ones and where",
	[undeclaredNames],
	function* ({ check }) {
		const undeclared = ["2 names TSchema_1", "4 names defaultLimit", "5 names Page"];

		expect(yield* check()).toBe(
			`Error: @shivaedev/probe: ${["tsconfig.json", "tsconfig.nodenext.json"]
				.flatMap((config) => undeclared.map((name) => `${config}: @shivaedev/probe/client.d.ts:${name}, which nothing declares`))
				.join("\n")}`,
		);
	},
	30_000,
);
