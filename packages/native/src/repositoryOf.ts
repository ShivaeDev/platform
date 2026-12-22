import { Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";

// The folder of the repository that the place is in, if it is in one.
export const repositoryOf = Effect.fn("Native.repositoryOf")(function* (folder: string) {
	const { exitCode, stdout } = yield* runCommand("git", ["rev-parse", "--show-toplevel"], { cwd: folder, extendEnv: true }).pipe(
		Effect.catchReason("PlatformError", "NotFound", () => Effect.succeed({ exitCode: 1, stdout: "" })),
	);
	return exitCode === 0 ? stdout.trim() : undefined;
});
