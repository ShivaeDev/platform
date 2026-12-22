import { expect } from "vitest";
import { platformShell } from "#quality/platformShell.ts";
import { repositoryHas, ruleKit } from "#quality/test-support/ruleKit.ts";

const PACKAGES = {
	build: {},
	draft: { private: true },
	events: {},
	plan: { private: true },
	platform: {
		dependencies: { "@shivaedev/draft": "workspace:*", "@shivaedev/quality": "workspace:*", "@shivaedev/sql": "workspace:*" },
	},
	quality: {},
	sql: {},
};

ruleKit.it(
	"platform carries every published runtime package, and no tooling or private one",
	[
		repositoryHas(
			{ content: JSON.stringify({ name: "workspace" }), path: "package.json" },
			{ content: JSON.stringify({ name: "@shivaedev/starter" }), path: "examples/starter/package.json" },
			...Object.entries(PACKAGES).map(([folder, fields]) => ({
				content: JSON.stringify({ name: `@shivaedev/${folder}`, ...fields }),
				path: `packages/${folder}/package.json`,
			})),
		),
	],
	function* ({ check }) {
		expect(yield* check(platformShell)).toStrictEqual([
			{ file: "packages/draft/package.json", message: expect.stringContaining("which is private"), subject: "@shivaedev/draft" },
			{ file: "packages/events/package.json", message: expect.stringContaining("runtime piece"), subject: "@shivaedev/events" },
			{ file: "packages/quality/package.json", message: expect.stringContaining("tooling package"), subject: "@shivaedev/quality" },
		]);
	},
);
