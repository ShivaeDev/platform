import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { generatedLayout, generatorRefuses, generatorWrites, titleLimitExported } from "#test/generatedOutput.ts";
import { biomeFormatted, committed, qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";

repositoryStory.it(
	"lint in a fresh checkout generates first, takes the output as a user of the code, and stops with the generator's message when it refuses",
	[
		qualityInstalled(),
		repositoryHas(...generatedLayout, titleLimitExported),
		biomeFormatted(),
		generatorWrites("MAX_TITLE_LENGTH", "TitleTaken"),
		committed(),
	],
	function* ({ reads, runs, writes }) {
		yield* outcomes([
			["lint", () => runs("lint"), expect.objectContaining({ outcome: "passed" })],
			["generated client", () => reads("src/generated/modules/notes/notes.ts"), expect.stringContaining("export const Notes")],
		]);

		yield* writes(generatorRefuses);
		yield* outcomes([
			[
				"lint of code the generator refuses",
				() => runs("lint"),
				expect.objectContaining({
					outcome: "invalid",
					stderr: expect.stringContaining("notes.create: run returns Map<string, number> at success, which has no exact wire form"),
				}),
			],
		]);
	},
	CLI_TIMEOUT,
);
