import { PathFilter } from "effect";
import { describe, expect, it } from "vitest";
import { gitignoreGlobs, validateGlobs } from "#config/globs.ts";

function ignoredAmong(patterns: readonly string[], paths: readonly string[]): readonly string[] {
	const filter = gitignoreGlobs(patterns);
	return paths.filter((path) =>
		path.endsWith("/") ? PathFilter.excludes(filter, path.slice(0, -1), { directory: true }) : PathFilter.excludes(filter, path),
	);
}

describe("gitignoreGlobs", () => {
	it("lets a later negation re-include a file that an earlier glob ignores", () => {
		expect(ignoredAmong(["src/generated/*", "!src/generated/README.md"], ["src/generated/client.ts", "src/generated/README.md"])).toStrictEqual([
			"src/generated/client.ts",
		]);
	});

	it("does not re-include a file inside an ignored directory", () => {
		expect(ignoredAmong(["src/generated/", "!src/generated/README.md"], ["src/generated/README.md"])).toStrictEqual(["src/generated/README.md"]);
	});

	it("matches a trailing-slash glob against directories and the files inside them, not a file of that name", () => {
		expect(ignoredAmong(["vendor/"], ["vendor/", "vendor/lib.ts", "src/vendor/lib.ts", "vendor"])).toStrictEqual([
			"vendor/",
			"vendor/lib.ts",
			"src/vendor/lib.ts",
		]);
	});

	it("anchors a glob with a leading or middle slash and matches a bare name at any depth", () => {
		expect(
			ignoredAmong(["/root.ts", "src/main.ts", "any.ts"], ["root.ts", "lib/root.ts", "src/main.ts", "lib/src/main.ts", "any.ts", "lib/any.ts"]),
		).toStrictEqual(["root.ts", "src/main.ts", "any.ts", "lib/any.ts"]);
	});

	it("reads a leading, trailing or middle ** across folders and any other ** as *", () => {
		expect(
			ignoredAmong(
				["**/fixtures", "docs/**", "src/**/*.gen.ts", "a**b.ts"],
				["x/fixtures/a.ts", "docs/a/b.md", "src/a.gen.ts", "src/a/b/c.gen.ts", "axyb.ts", "ax/yb.ts"],
			),
		).toStrictEqual(["x/fixtures/a.ts", "docs/a/b.md", "src/a.gen.ts", "src/a/b/c.gen.ts", "axyb.ts"]);
	});
});

describe("validateGlobs", () => {
	it("accepts a negated glob that names a current file and reports one that names none", () => {
		const options = {
			suites: [
				{ glob: "!e2e/keep.ts", reason: "Kept." },
				{ glob: "!gone.ts", reason: "Stale." },
			],
		};

		expect(validateGlobs({ files: ["e2e/keep.ts"], options })).toStrictEqual([
			'suites.1.glob: "!gone.ts" matches no current file. Remove the stale glob.',
		]);
	});
});
