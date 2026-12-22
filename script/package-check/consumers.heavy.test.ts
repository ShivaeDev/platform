import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { consumers, failingScenario, undeclaredNames } from "#package-check/test-support/consumers.ts";
import { packingGitConsumer } from "#package-check/test-support/packingGitConsumer.ts";

consumers.it(
	"leaves no Git packer writing when consumer cleanup begins",
	[packingGitConsumer],
	function* ({ check, remaining, writesAtCleanup }) {
		yield* outcomes([
			["consumer check", () => check(), undefined],
			["writes at cleanup", () => writesAtCleanup(), []],
			["remaining installs", () => remaining(), []],
		]);
	},
	30_000,
);

consumers.it(
	"keeps each install until its checks end, removes it before the next one, and fails with the check that fails",
	[failingScenario],
	function* ({ check, observations, remaining }) {
		yield* outcomes([
			["consumer check", () => check(), expect.stringContaining("scenario defect")],
			[
				"observations",
				() => observations(),
				[
					{ directories: 1, stage: "consumer" },
					{ directories: 1, stage: "bin" },
					{ directories: 1, stage: "scenario" },
				],
			],
			["remaining installs", () => remaining(), []],
		]);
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
