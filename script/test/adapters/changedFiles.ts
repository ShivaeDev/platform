import { globSync } from "node:fs";
import { matchesGlob, relative } from "node:path";
import { GitVCSProvider, type VCSProvider } from "vitest/node";

// Tests reach these files by path, where Vitest's import graph cannot follow. Each line names the folders whose tests read them.
// A file that no line covers goes to Vitest as it is, and the workspace's `forceRerunTriggers` then decide whether it runs every test.
const READERS: readonly (readonly [files: string, tests: readonly string[]])[] = [
	["packages/*/quality.fences.config.ts", []],
	["examples/starter/**", ["examples/starter", "packages/create-app", "script"]],
	["packages/create-app/**", ["packages/create-app", "script"]],
	["packages/skills/skills/**", ["packages/skills", "packages/create-app", "script"]],
	["script/{package-check,quality,release,starter-published}/**", ["script"]],
];

export function testsReading(root: string, file: string) {
	const line = READERS.find(([files]) => matchesGlob(relative(root, file), files));
	return line === undefined
		? [file]
		: line[1].flatMap((folder) => globSync(`${root}${folder}/**/*.{spec,test}.{ts,tsx}`, { exclude: (path) => path.includes("node_modules") }));
}

export function changedFiles(root: string): VCSProvider {
	const git = new GitVCSProvider();
	return {
		async findChangedFiles(options) {
			const files = await git.findChangedFiles(options);
			return [...new Set(files.flatMap((file) => testsReading(root, file)))];
		},
	};
}
