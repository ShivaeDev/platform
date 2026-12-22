import { Effect, FileSystem, Option, Path } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { readIfPresent } from "#files.ts";

const NO_REPOSITORY = 128;
const LINE_END = 10;

// Adds what sync generates to the application's .gitignore unless git already ignores it, from this file or one above it. Without a repository or without git there is nothing to add.
export const ignoreGenerated = Effect.fn("Native.ignoreGenerated")(function* (root: string, folders: readonly string[], files: readonly string[]) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	// A folder is asked about through a file inside it, because git matches a pattern for folders only against one that exists.
	const asked = new Map([
		...folders.map((folder) => [`${folder}/generated`, `/${folder}/`] as const),
		...files.map((name) => [name, `/${name}`] as const),
	]);
	const { exitCode, stdout } = yield* runCommand("git", ["check-ignore", "--no-index", ...asked.keys()], { cwd: root, extendEnv: true }).pipe(
		Effect.catchReason("PlatformError", "NotFound", () => Effect.succeed({ exitCode: NO_REPOSITORY, stdout: "" })),
	);
	const ignored = new Set(stdout.split("\n"));
	const lines = [...asked].flatMap(([name, line]) => (ignored.has(name) ? [] : [line]));
	if (exitCode >= NO_REPOSITORY || lines.length === 0) {
		return;
	}
	const list = path.join(root, ".gitignore");
	const last = Option.getOrElse(yield* readIfPresent(list), () => new Uint8Array()).at(-1);
	const separator = last === undefined || last === LINE_END ? "" : "\n";
	yield* fs.writeFileString(list, `${separator}${lines.join("\n")}\n`, { flag: "a" });
});
