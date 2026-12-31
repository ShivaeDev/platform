import { Effect } from "effect";
import { commandOutput } from "@shivaedev/command/runCommand.ts";
import { importers } from "#test/importers.ts";

const MODULE = /\.tsx?$/u;
const TEST = /(?<!\btypecheck)\.(?:spec|test)\.tsx?$/u;
const EVERY_TEST = "every test";

// Imports cannot tell which tests open a file by its path or run under it, so the first line that matches a changed file names them by
// their folders. A module or a page of prose without a line runs the tests that import it.
const READERS: readonly (readonly [files: RegExp, tests: readonly string[] | typeof EVERY_TEST])[] = [
	[/^packages\/[^/]+\/quality\.fences\.config\.ts$/u, []],
	[/^\.github\/workflows\/(?!ci\.yml$)/u, []],
	[/^examples\/starter\//u, ["examples/starter", "packages/create-app"]],
	[/^examples\/website\//u, ["examples/website"]],
	[/^packages\/create-app\//u, ["packages/create-app", "script"]],
	[/^packages\/skills\/skills\//u, ["packages/skills", "packages/create-app"]],
	[/^script\/(?:package-check|quality|release|starter-published)\//u, ["script"]],
	[/^(?:script|packages\/(?:skills|vitest-rerun))\/.*(?<!\.(?:spec|test))\.(?:md|tsx?)$/u, EVERY_TEST],
	[/\.config\.[^./]+$|(?<!\.(?:md|tsx?))$/u, EVERY_TEST],
];

interface RelatedTests {
	readonly all?: string;
	readonly tests: readonly string[];
	readonly untested: readonly string[];
}

function dependents(importing: ReadonlyMap<string, readonly string[]>, file: string): readonly string[] {
	const reached = new Set([file]);
	for (const path of reached) {
		for (const importer of importing.get(path) ?? []) {
			reached.add(importer);
		}
	}
	return [...reached];
}

// Names the tests that a change can break, or in `all` why every test has to run: a change to the runner, or an import it cannot follow.
export const relatedTests = Effect.fn("RelatedTests.relatedTests")(function* (root: string, changed: readonly string[]) {
	const readers = new Map(changed.map((file) => [file, READERS.find(([files]) => files.test(file))?.[1]]));
	const everywhere = changed.find((file) => readers.get(file) === EVERY_TEST);
	if (everywhere !== undefined) {
		return { all: `${everywhere} changed`, tests: [], untested: [] } satisfies RelatedTests;
	}
	const listed = yield* commandOutput("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { cwd: root });
	const modules = [...new Set(listed.split("\0"))].filter((path) => MODULE.test(path));
	const { found, unresolved } = yield* importers(root, modules);
	const [lost] = unresolved;
	if (lost !== undefined) {
		return { all: `${lost.from} imports ${lost.specifier}, which leads nowhere`, tests: [], untested: [] } satisfies RelatedTests;
	}
	const tests = modules.filter((path) => TEST.test(path));
	for (const test of tests) {
		for (const config of ["script/test/vitest.config.ts", "vitest.config.ts", `${test.split("/").slice(0, 2).join("/")}/vitest.config.ts`]) {
			found.set(config, [...(found.get(config) ?? []), test]);
		}
	}
	const known = new Set(tests);
	const selected = new Map(
		changed.map((file) => {
			const folders = readers.get(file);
			return [
				file,
				Array.isArray(folders)
					? tests.filter((test) => folders.some((folder) => test.startsWith(`${folder}/`)))
					: dependents(found, file).filter((path) => known.has(path)),
			];
		}),
	);
	return {
		tests: tests.filter((test) => [...selected.values()].some((related) => related.includes(test))),
		untested: changed.filter((file) => selected.get(file)?.length === 0),
	} satisfies RelatedTests;
});
