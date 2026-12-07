import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { emptyScope, type IgnoreScope, isIgnored, withIgnoreFile } from "#inventory/ignoreScope.ts";

const ROOT = join("/", "repository");

function scopeOf(...files: readonly (readonly [string, string])[]): IgnoreScope {
	return files.reduce((scope, [directory, contents]) => withIgnoreFile(scope, join(ROOT, directory), contents), emptyScope);
}

function ignoredAmong(scope: IgnoreScope, paths: readonly string[]): readonly string[] {
	return paths.filter((path) => isIgnored(scope, join(ROOT, path), path.endsWith("/")));
}

describe("isIgnored", () => {
	it("lets a nested .gitignore re-include a directory that a .gitignore above ignores", () => {
		const scope = scopeOf(["", "build/\n*.scratch.ts\n"], ["packages/z", "!build/\n"]);

		expect(
			ignoredAmong(scope, ["packages/w/build/", "packages/z/build/", "packages/z/build/keep.ts", "packages/z/build/a.scratch.ts"]),
		).toStrictEqual(["packages/w/build/", "packages/z/build/a.scratch.ts"]);
	});

	it("keeps applying an anchored line of the root .gitignore inside a directory a nested .gitignore re-includes", () => {
		const scope = scopeOf(["", "build/\n/packages/z/build/gen.ts\n"], ["packages/z", "!build/\n"]);

		expect(ignoredAmong(scope, ["packages/z/build/gen.ts", "packages/z/build/keep.ts", "packages/z/build/sub/gen.ts"])).toStrictEqual([
			"packages/z/build/gen.ts",
		]);
	});

	it("anchors a nested .gitignore's lines at its own directory", () => {
		const scope = scopeOf(["packages/y", "/generated/*\n!generated/keep.ts\n"]);

		expect(ignoredAmong(scope, ["packages/y/generated/drop.ts", "packages/y/generated/keep.ts", "packages/y/src/generated/drop.ts"])).toStrictEqual([
			"packages/y/generated/drop.ts",
		]);
	});

	it("decides nothing above the first .gitignore or for its own directory", () => {
		const scope = scopeOf(["packages/y", "*\n"]);

		expect(ignoredAmong(scope, ["packages/y/", "packages/x.ts", "packages/y/a.ts"])).toStrictEqual(["packages/y/a.ts"]);
	});
});
