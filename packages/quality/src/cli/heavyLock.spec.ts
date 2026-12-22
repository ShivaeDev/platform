import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { heavyLint } from "#test/heavyLint.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";

heavyLint.it(
	"a second lint waits for the one that runs, and starts its check when that one is interrupted",
	[],
	function* ({ biomeStarted, finishes, interrupts, lockExists, lockPollPasses, nextEvent, starts }) {
		yield* starts("first");
		yield* outcomes([["first lint", () => nextEvent("first"), "Biome started"]]);

		yield* starts("second");
		yield* outcomes([
			["second lint", () => nextEvent("second"), "Waiting for lock"],
			["second Biome", () => biomeStarted("second"), false],
		]);

		yield* interrupts("first");
		yield* outcomes([["first lint", () => nextEvent("first"), "Exited 130"]]);

		yield* lockPollPasses();
		yield* outcomes([["second lint", () => nextEvent("second"), "Biome started"]]);

		yield* finishes("second");
		yield* outcomes([
			["second lint", () => nextEvent("second"), "Exited 0"],
			["lock", () => lockExists(), false],
		]);
	},
	CLI_TIMEOUT,
);
