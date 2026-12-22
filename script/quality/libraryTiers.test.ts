import { expect } from "vitest";
import { libraryTiers } from "#quality/libraryTiers.ts";
import { repositoryHas, ruleKit } from "#quality/test-support/ruleKit.ts";

const platform = { "@shivaedev/platform": "workspace:*" };

ruleKit.it(
	"only applications list platform: a library or the workspace root that does so in any dependency map is reported",
	[
		repositoryHas(
			{ content: JSON.stringify({ dependencies: platform, name: "@shivaedev/starter" }), path: "examples/starter/package.json" },
			{ content: JSON.stringify({ devDependencies: platform, name: "workspace" }), path: "package.json" },
			{ content: JSON.stringify({ devDependencies: platform, name: "@shivaedev/platform" }), path: "packages/platform/package.json" },
			{
				content: JSON.stringify({ dependencies: platform, name: "@shivaedev/sql", optionalDependencies: platform, peerDependencies: platform }),
				path: "packages/sql/package.json",
			},
		),
	],
	function* ({ check }) {
		expect((yield* check(libraryTiers)).map(({ file, subject }) => `${file} ${subject}`)).toStrictEqual([
			"package.json devDependencies",
			"packages/sql/package.json dependencies",
			"packages/sql/package.json optionalDependencies",
			"packages/sql/package.json peerDependencies",
		]);
	},
);
