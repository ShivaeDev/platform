import { globSync } from "node:fs";
import { relative } from "node:path";
import { GitVCSProvider, type VCSProvider } from "vitest/node";

// Tests open these files by path, where Vitest's import graph cannot follow. Each line names the folders whose tests open them.
// A file without a line stays itself, and the workspace's `forceRerunTriggers` then decide whether it runs every test. They still cover the
// listed files, so a Vitest without `vcsProvider` runs every test for them.
const READERS: readonly (readonly [files: RegExp, tests: readonly string[]])[] = [
	[/^packages\/[^/]+\/quality\.fences\.config\.ts$/u, []],
	[/^\.github\/workflows\/(?!ci\.yml$)/u, []],
	[/^examples\/starter\//u, ["examples/starter", "packages/create-app"]],
	[/^packages\/create-app\//u, ["packages/create-app", "script"]],
	[/^packages\/skills\/skills\//u, ["packages/skills", "packages/create-app"]],
	[/^script\/(?:package-check|quality|release|starter-published)\//u, ["script"]],
];

export function testsReading(root: string, file: string) {
	const line = READERS.find(([files]) => files.test(relative(root, file)));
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
