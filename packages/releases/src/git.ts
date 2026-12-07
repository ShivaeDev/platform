import { Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { GitError } from "#error.ts";

export const git = Effect.fn("Releases.git")(function* (root: string, args: readonly string[]) {
	const result = yield* runCommand("git", args, { cwd: root });
	if (result.exitCode !== 0) {
		return yield* new GitError({ cause: result, message: `git ${args.join(" ")}: ${result.stderr.trim()}` });
	}
	return result.stdout;
});
