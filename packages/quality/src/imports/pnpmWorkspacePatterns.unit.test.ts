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
		["a packages key with no value", "packages:\ncatalog:\n  effect: 4.0.0\n"],
		["an empty file", "# no packages yet\n"],
	] as const)("reads no pattern from %s", ([_, text]) => {
		expect(pnpmWorkspacePatterns(text)).toStrictEqual(Result.succeed([]));
	});

	it.for([
		["a scalar packages value", "packages: apps/*\n", "expected packages to be a list of strings (packages: Expected array | null)"],
		[
			"malformed YAML outside the packages list",
			"packages: [apps/*]\ncatalog:\n\teffect: 4.0.0\n",
			"Tabs cannot be used for YAML indentation at line 3",
		],
	] as const)("refuses %s instead of dropping packages, naming the problem", ([_, text, reason]) => {
		const parsed = pnpmWorkspacePatterns(text);
		expect(Result.isFailure(parsed) ? parsed.failure.message : undefined).toBe(`pnpm-workspace.yaml: ${reason}`);
	});
});
