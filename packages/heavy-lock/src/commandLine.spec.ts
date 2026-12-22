import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { CLI_TIMEOUT_MS, inRepository, lockStory, psFails, workingDirectory } from "#test/kit.ts";

lockStory.it(
	"second waits while first holds the lock, names first's pid, command, directory and branch, and runs once first's command exits",
	[inRepository("feature/users")],
	function* ({ cli }) {
		yield* cli.starts("first", cli.commands.holdsUntilReleased);
		yield* cli.starts("second", cli.commands.exitsWith(0));
		expect(yield* cli.stateOf("second")).toBe("waiting");
		const first = yield* cli.pidOf("first");

		yield* cli.releases("first");
		yield* cli.pollIntervalPasses("second");

		yield* outcomes([
			[
				"printed by second",
				() => cli.printedBy("second"),
				[
					`heavy-process lock: waiting for pid ${first} running \`${cli.commands.holdsUntilReleased.join(" ")}\` in <story directory>/repository on branch feature/users since <time> (0s)`,
					"heavy-process lock: acquired after 1s",
				],
			],
			["second ran its command", () => cli.ranItsCommand("second"), true],
		]);
	},
	CLI_TIMEOUT_MS,
);

lockStory.it(
	"a wrapped build that ready calls runs at once under ready's hold, and ready still holds the lock after build exits",
	[workingDirectory("/")],
	function* ({ cli }) {
		yield* cli.runs("ready", cli.commands.callsWrappedBuild);

		yield* outcomes([
			["holder id after build", () => cli.holderIdGivenTo("ready"), "ready's holder id"],
			["ready's exit code", () => cli.exitCodeOf("ready"), 0],
			["printed by ready", () => cli.printedBy("ready"), []],
		]);
	},
	CLI_TIMEOUT_MS,
);

lockStory.it(
	"behind the two separators of pnpm heavy --, check's command gets its arguments unchanged, and its output and exit code 3 are the CLI's own",
	[],
	function* ({ cli }) {
		yield* cli.invokedWith("check", ["--", "--", ...cli.commands.reportsArguments("--help", "--unknown", "", "two words", "--")]);

		yield* outcomes([
			["exit code", () => cli.exitCodeOf("check"), 3],
			["standard error", () => cli.printedBy("check"), ["compiling"]],
			["standard output", () => cli.standardOutputOf("check"), "running\n--help\n--unknown\n\ntwo words\n--\n"],
		]);
	},
	CLI_TIMEOUT_MS,
);

lockStory.it(
	"pnpm heavy -- without a command shows usage and exits 1",
	[],
	function* ({ cli }) {
		yield* cli.invokedWith("check", ["--", "--"]);

		yield* outcomes([
			["error", () => cli.printedBy("check"), ["ERROR", "  Missing required argument: command"]],
			["exit code", () => cli.exitCodeOf("check"), 1],
			["usage", () => cli.standardOutputOf("check"), expect.stringContaining("heavy-lock [flags] <command> [<args...>]")],
		]);
	},
	CLI_TIMEOUT_MS,
);

lockStory.it(
	"a command that cannot start makes the CLI print why and exit 127",
	[],
	function* ({ cli }) {
		yield* cli.runs("check", ["no-such-command-anywhere"]);

		yield* outcomes([
			["check's exit code", () => cli.exitCodeOf("check"), 127],
			["printed by check", () => cli.printedBy("check"), [expect.stringMatching(/^no-such-command-anywhere: /u)]],
		]);
	},
	CLI_TIMEOUT_MS,
);

lockStory.it(
	"with the BusyBox ps of an Alpine image, the CLI says what to install, exits 1 and leaves check's command unstarted",
	[psFails("rejects -p")],
	function* ({ cli }) {
		yield* cli.runs("check", cli.commands.exitsWith(0));

		yield* outcomes([
			["check ran its command", () => cli.ranItsCommand("check"), false],
			["check's exit code", () => cli.exitCodeOf("check"), 1],
			[
				"printed by check",
				() => cli.printedBy("check"),
				[
					"heavy-lock: Could not read this process's start time because this ps does not support `ps -o lstart= -p <pid>`, as BusyBox ps in Alpine images does not; install procps, or set CI to run the command without the lock.",
				],
			],
		]);
	},
	CLI_TIMEOUT_MS,
);
