import { Effect, FileSystem, Path } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";

// The folder of the repository that the place is in, if it is in one.
export const repositoryOf = Effect.fn("Native.repositoryOf")(function* (folder: string) {
	const { exitCode, stdout } = yield* runCommand("git", ["rev-parse", "--show-toplevel"], { cwd: folder, extendEnv: true }).pipe(
		Effect.catchReason("PlatformError", "NotFound", () => Effect.succeed({ exitCode: 1, stdout: "" })),
	);
	return exitCode === 0 ? stdout.trim() : undefined;
});

// Whether a file, named by its real path, lies in the application's repository. One that does is a commit away from being published, also
// when git ignores it.
export const isInRepository = Effect.fn("Native.isInRepository")(function* (root: string, file: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const repository = yield* fs.realPath((yield* repositoryOf(root)) ?? root);
	return `${file}${path.sep}`.startsWith(`${repository}${path.sep}`);
});
