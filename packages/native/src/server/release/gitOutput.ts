import { Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { refuse } from "#server/release/Refused.ts";

export const gitOutput = Effect.fn("Native.gitOutput")(function* (root: string, args: readonly string[]) {
	const { exitCode, stdout } = yield* runCommand("git", args, { cwd: root, extendEnv: true }).pipe(
		Effect.catchReason("PlatformError", "NotFound", () => refuse("Install git; a release is built from a commit")),
	);
	return exitCode === 0 ? stdout : yield* refuse(`Put the application in a git repository with a commit; ${root} has none`);
});
