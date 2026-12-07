import { Result } from "effect";
import { describe, expect, it } from "vitest";
import { pnpmWorkspacePatterns } from "#imports/pnpmWorkspacePatterns.ts";

const BLOCK = [
	"# workspace",
	"packages:",
	"  - apps/*",
	"# libraries",
	"  - 'libs/*' # shared",
	'  - "tools/#build"',
	"",
	"  -   '!**/fixtures/**'",
	"catalog:",
	"  effect: 4.0.0",
].join("\n");

describe("pnpm workspace patterns", () => {
	it("reads a block list through comments at any column, quotes and trailing comments, and stops at the next key", () => {
		expect(pnpmWorkspacePatterns(BLOCK)).toStrictEqual(Result.succeed(["apps/*", "libs/*", "tools/#build", "!**/fixtures/**"]));
	});

	it.for([
		["list items at column 0", "packages:\n- apps/*\n- libs/*\n", ["apps/*", "libs/*"]],
		["a flow list over several lines", "packages: [\n  apps/*, # apps\n  'libs/*',\n]\n", ["apps/*", "libs/*"]],
		["a quoted packages key", '"packages":\n  - apps/*\n', ["apps/*"]],
		["quoted patterns with braces in a flow list", "'packages': [\"apps/{web,admin}\", 'libs/*']\n", ["apps/{web,admin}", "libs/*"]],
		["no packages key", "catalog:\n  effect: 4.0.0\n", []],
		["a packages key with no value", "packages:\ncatalog:\n  effect: 4.0.0\n", []],
		["an empty file", "# no packages yet\n", []],
		["an unquoted brace pattern in a block list", "packages:\n  - apps/{web,admin}\n", ["apps/{web,admin}"]],
		["a folded block scalar item", "packages:\n  - >-\n    apps/*\n", ["apps/*"]],
		["a list reached through an alias", "shared: &apps [apps/*]\npackages: *apps\n", ["apps/*"]],
	] satisfies ReadonlyArray<readonly [unknown, unknown, unknown]>)("reads %s", ([_, text, patterns]) => {
		expect(pnpmWorkspacePatterns(text)).toStrictEqual(Result.succeed(patterns));
	});

	it.for([
		["an unknown escape", 'packages:\n  - "apps/\\q"\n', "Invalid YAML escape '\\q'"],
		["an empty item", "packages:\n  -\n", "expected packages to be a list of strings (packages.0: Expected string)"],
		["a mapping item", "packages:\n  - {apps: true}\n", "expected packages to be a list of strings (packages.0: Expected string)"],
		["a number item", "packages:\n  - 1\n", "expected packages to be a list of strings (packages.0: Expected string)"],
		["text after the flow list", "packages: [apps/*] unexpected\n", "Unexpected flow collection content at flow offset 9"],
		["a key among the items", "packages:\n  - apps/*\n  libs: true\n", "Unexpected indentation of 2 spaces at line 3"],
		["a scalar packages value", "packages: apps/*\n", "expected packages to be a list of strings (packages: Expected array | null)"],
		["an unclosed flow list", "packages: [apps/*\n", "Expected ',' at flow offset 8"],
		["an unquoted brace pattern in a flow list", "packages: [apps/{web,admin}]\n", "A flow plain scalar cannot contain '[' or '{' at flow offset 1"],
		[
			"an unquoted negation, which YAML reads as a tag",
			"packages:\n  - !**/fixtures/**\n",
			"Unsupported YAML tag '!**/fixtures/**', only the core tags !!str, !!int, !!float, !!bool, !!null, !!seq, !!map are supported",
		],
		["a duplicate packages key", "packages: [apps/*]\npackages: [libs/*]\n", "Duplicate key 'packages' at line 2"],
		[
			"malformed YAML outside the packages list",
			"packages: [apps/*]\ncatalog:\n\teffect: 4.0.0\n",
			"Tabs cannot be used for YAML indentation at line 3",
		],
		["a document that is not a mapping", "- apps/*\n", "expected packages to be a list of strings (Expected object | null)"],
	] satisfies ReadonlyArray<readonly [unknown, unknown, unknown]>)(
		"refuses %s instead of dropping packages, naming the problem",
		([_, text, reason]) => {
			const parsed = pnpmWorkspacePatterns(text);
			expect(Result.isFailure(parsed) ? parsed.failure.message : undefined).toBe(`pnpm-workspace.yaml: ${reason}`);
		},
	);
});
