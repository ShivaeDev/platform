import { Effect, FileSystem, Option, Path } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { readIfPresent } from "#files.ts";

// Adds what sync generates to the application's .gitignore unless git already ignores it, from this file or one above it.
export const ignoreGenerated = Effect.fn("Native.ignoreGenerated")(function* (root: string, folders: readonly string[], files: readonly string[]) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	// A folder is asked about through a file inside it, because git matches a pattern for folders only against one that exists.
	const asked = new Map([
		...folders.map((folder) => [`${folder}/generated`, `/${folder}/`] as const),
		...files.map((name) => [name, `/${name}`] as const),
	]);
	const { exitCode, stdout } = yield* runCommand("git", ["check-ignore", "--no-index", ...asked.keys()], { cwd: root, extendEnv: true });
	const noRepository = exitCode > 1;
	const ignored = stdout.split("\n");
	const lines = [...asked].flatMap(([name, line]) => (ignored.includes(name) ? [] : [line]));
	if (noRepository || lines.length === 0) {
		return;
	}
	const list = path.join(root, ".gitignore");
	const text = new TextDecoder().decode(Option.getOrElse(yield* readIfPresent(list), () => new Uint8Array()));
	const separator = text === "" || text.endsWith("\n") ? "" : "\n";
	yield* fs.writeFileString(list, `${text}${separator}${lines.join("\n")}\n`);
});
