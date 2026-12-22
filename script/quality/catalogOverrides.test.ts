import { expect } from "vitest";
import { catalogOverrides } from "#quality/catalogOverrides.ts";
import { repositoryHas, ruleKit } from "#quality/test-support/ruleKit.ts";

ruleKit.it(
	"overrides in a manifest, which pnpm ignores, and overrides outside the catalog are reported",
	[
		repositoryHas(
			{ content: "{}", path: "package.json" },
			{ content: JSON.stringify({ overrides: {}, pnpm: {}, resolutions: {} }), path: "packages/a/package.json" },
			{
				content: "catalog:\n  effect: 4.0.4\noverrides:\n  effect: catalog:\n  other: 'catalog:stable'\n  third: 4.0.4\n",
				path: "pnpm-workspace.yaml",
			},
		),
	],
	function* ({ check }) {
		expect(yield* check(catalogOverrides)).toStrictEqual([
			...["overrides", "pnpm", "resolutions"].map((key) => ({
				file: "packages/a/package.json",
				message: expect.stringContaining(`"${key}" is not read by pnpm`),
			})),
			{ file: "pnpm-workspace.yaml", line: 6, message: expect.stringContaining('override "third: 4.0.4" names a version outside the catalog') },
		]);
	},
);
