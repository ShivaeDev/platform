import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { CLI_TIMEOUT_MS, heldBy, lockStory } from "#test/kit.ts";

lockStory.it(
	"a closing terminal, a timeout and Ctrl-C each reach what check's command started, and the CLI exits with the command's code and frees the lock",
	[],
	function* ({ cli, lock }) {
		yield* cli.starts("check", cli.commands.withDescendantExitingOnInterrupt(10));
		expect(yield* lock.holder()).toBe("check");

		yield* cli.receives("check", "SIGHUP");
		yield* cli.receives("check", "SIGTERM");
		yield* cli.receives("check", "SIGINT");

		yield* outcomes([
			[
				"check's output",
				() => cli.standardOutputOf("check"),
				"running\ndescendant received SIGHUP\ndescendant received SIGTERM\ndescendant received SIGINT\n",
			],
			["check's exit code", () => cli.exitCodeOf("check"), 10],
			["lock holder", () => lock.holder(), "nobody"],
		]);
	},
	CLI_TIMEOUT_MS,
);

lockStory.it(
	"when check's command is killed for its memory, the CLI exits 137",
	[],
	function* ({ cli }) {
		yield* cli.runs("check", cli.commands.killsItself);

		const exitCode = yield* cli.exitCodeOf("check");
		expect(exitCode).toBe(137);
	},
	CLI_TIMEOUT_MS,
);

lockStory.it(
	"Ctrl-C ends second's wait with exit 130 and leaves build's lock with no file of second's beside it",
	[heldBy("build")],
	function* ({ cli, lock }) {
		yield* cli.starts("second", cli.commands.exitsWith(0));
		expect(yield* cli.stateOf("second")).toBe("waiting");

		yield* cli.receives("second", "SIGINT");

		yield* outcomes([
			["files beside the lock", () => lock.filesBesideLock(), ["heavy-process.lock"]],
			["lock holder", () => lock.holder(), "build"],
			["second's exit code", () => cli.exitCodeOf("second"), 130],
		]);
	},
	CLI_TIMEOUT_MS,
);
