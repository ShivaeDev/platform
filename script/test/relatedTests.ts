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
	[/^packages\/create-app\//u, ["packages/create-app", "script"]],
	[/^packages\/skills\/skills\//u, ["packages/skills", "packages/create-app"]],
	[/^script\/(?:package-check|quality|release|starter-published)\//u, ["script"]],
	[/^(?:script|packages\/(?:skills|vitest-rerun))\/.*(?<!\.(?:spec|test))\.(?:md|tsx?)$/u, EVERY_TEST],
	[/\.config\.[^./]+$|(?<!\.(?:md|tsx?))$/u, EVERY_TEST],
];

export interface RelatedTests {
	// Why every test runs, when the change cannot be narrowed.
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

// Which tests a change can break. It runs every test rather than leave one out when it cannot follow an import.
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
	// A test also runs under its package's config or the shared one, and under this runner's, with the setup files and environments that they name.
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
		tests: [...new Set([...selected.values()].flat())].sort(),
		untested: changed.filter((file) => selected.get(file)?.length === 0),
	} satisfies RelatedTests;
});
