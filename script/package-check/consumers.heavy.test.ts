import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { consumers, failingScenario } from "#package-check/test-support/consumers.ts";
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
