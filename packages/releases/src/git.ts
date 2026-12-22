import { Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { GitError } from "#error.ts";

const NEWLINE = 10;

export const git = Effect.fn("Releases.git")(function* (root: string, args: readonly string[], input?: string) {
	const result = yield* runCommand("git", args, { cwd: root, input });
	if (result.exitCode !== 0) {
		return yield* new GitError({ cause: result, message: `git ${args.join(" ")}: ${result.stderr.trim()}` });
	}
	return result.stdout;
});

// One process reads every file: a release needs the manifest and the changelog of each package at its base.
export const readFilesAt = Effect.fn("Releases.readFilesAt")(function* (root: string, revision: string, paths: readonly string[]) {
	const listing = yield* git(root, ["cat-file", "--batch=%(objectsize)"], paths.map((path) => `${revision}:${path}\n`).join(""));
	const bytes = new TextEncoder().encode(listing);
	const decoder = new TextDecoder();
	const files = new Map<string, string>();
	let start = 0;
	for (const path of paths) {
		const content = bytes.indexOf(NEWLINE, start) + 1;
		const end = content + Number(decoder.decode(bytes.subarray(start, content)));
		files.set(path, decoder.decode(bytes.subarray(content, end)));
		start = end + 1;
	}
	return files;
});
