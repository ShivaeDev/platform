import { expect } from "vitest";
import { catalogOnly } from "#quality/catalogOnly.ts";
import { repositoryHas, ruleKit } from "#quality/test-support/ruleKit.ts";

ruleKit.it(
	"every manifest takes outside packages from the catalog and our own through workspace:*, in all four dependency maps",
	[
		repositoryHas(
			{
				content: JSON.stringify({
					dependencies: { "@shivaedev/a": "catalog:", "@shivaedev/b": "workspace:*", effect: "catalog:" },
					devDependencies: { knip: "^5.0.0", vitest: "catalog:stable" },
				}),
				path: "package.json",
			},
			{
				content: JSON.stringify({ name: "app", optionalDependencies: { "@shivaedev/a": "1.0.0" }, peerDependencies: { react: ">=19" } }),
				path: "examples/app/package.json",
			},
			{ content: JSON.stringify({ name: "@shivaedev/a" }), path: "packages/a/package.json" },
			{ content: JSON.stringify({ name: "@shivaedev/b" }), path: "packages/b/package.json" },
		),
	],
	function* ({ check }) {
		expect((yield* check(catalogOnly)).map(({ file, message }) => `${file}: ${message}`)).toStrictEqual([
			expect.stringContaining('package.json: dependencies entry "@shivaedev/a": "catalog:" points at a workspace package'),
			expect.stringContaining('package.json: devDependencies entry "knip": "^5.0.0" bypasses the catalog'),
			expect.stringContaining('examples/app/package.json: optionalDependencies entry "@shivaedev/a": "1.0.0" points at a workspace package'),
			expect.stringContaining('examples/app/package.json: peerDependencies entry "react": ">=19" bypasses the catalog'),
		]);
	},
);
