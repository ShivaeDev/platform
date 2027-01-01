import { join } from "node:path";
import { Effect } from "effect";
import { commandOutput } from "@shivaedev/command/runCommand.ts";
import { readIfThere } from "#readIfThere.ts";

const trackedFiles = Effect.fn("CreateApp.trackedFiles")(function* (target: string, patterns: readonly string[]) {
	const paths = (yield* commandOutput("git", ["ls-files", "-z", "--", ...patterns], { cwd: target })).split("\0").filter(Boolean);
	return new Map(yield* Effect.forEach(paths, (path) => Effect.map(readIfThere(join(target, path)), (source) => [path, source] as const)));
});

export function sourceFiles(target: string) {
	return trackedFiles(target, ["*.ts", "*.tsx"]);
}

// The shared skills are copies that the update brings itself, and CLAUDE.md is a link to AGENTS.md.
export function docFiles(target: string) {
	return trackedFiles(target, ["*.md", ":!.agents", ":!.claude", ":!CLAUDE.md", ":!**/CLAUDE.md"]);
}
