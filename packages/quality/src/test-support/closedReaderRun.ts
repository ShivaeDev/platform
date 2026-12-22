import { join } from "node:path";
import { Effect, FileSystem } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { qualityArgs } from "#testing/adapters/cli.ts";
import { isolatedEnvironment } from "#testing/adapters/git.ts";

// The reader closes its end of the pipe and leaves the FIFO only as it exits, and quality starts once the FIFO reports that exit, so quality writes into a pipe with no reader. The shell prints quality's own exit status, which the pipeline's status hides.
const CLOSED_READER = 'exec 3>&1; mkfifo "$0"; { cat "$0" >/dev/null; "$@" 3>&-; echo "$?" >&3; } | { exec <&- 4>"$0"; }';

export const closedReaderRun = Effect.fn("ClosedReader.closedReaderRun")(function* (root: string, args: readonly string[]) {
	const fifo = join(yield* (yield* FileSystem.FileSystem).makeTempDirectoryScoped({ prefix: "quality-closed-reader-" }), "reader");
	const run = yield* runCommand("sh", ["-c", CLOSED_READER, fifo, "node", ...qualityArgs(args)], { cwd: root, env: isolatedEnvironment(root) });
	const status = run.stdout.trim();
	if (run.exitCode !== 0 || !/^\d+$/u.test(status)) {
		return yield* Effect.die(
			new Error(`The closed reader pipeline ended with ${run.exitCode} and printed ${JSON.stringify(run.stdout)}: ${run.stderr}`),
		);
	}
	return { exitCode: Number(status), stderr: run.stderr, stdout: "" };
}, Effect.scoped);
