import { expect } from "vitest";
import { platformShell } from "#quality/platformShell.ts";
import { repositoryHas, ruleKit } from "#quality/test-support/ruleKit.ts";

ruleKit.it(
	"names a runtime package that platform does not carry and a tooling package that it does",
	[
		repositoryHas(
			{ content: JSON.stringify({ name: "workspace" }), path: "package.json" },
			{
				content: JSON.stringify({
					dependencies: { "@shivaedev/quality": "workspace:*", "@shivaedev/sql": "workspace:*" },
					name: "@shivaedev/platform",
				}),
				path: "packages/platform/package.json",
			},
			{ content: JSON.stringify({ name: "@shivaedev/sql" }), path: "packages/sql/package.json" },
			{ content: JSON.stringify({ name: "@shivaedev/events" }), path: "packages/events/package.json" },
			{ content: JSON.stringify({ name: "@shivaedev/quality" }), path: "packages/quality/package.json" },
			{ content: JSON.stringify({ name: "@shivaedev/build" }), path: "packages/build/package.json" },
			{ content: JSON.stringify({ name: "@shivaedev/starter" }), path: "examples/starter/package.json" },
		),
	],
	function* ({ check }) {
		const findings = yield* check(platformShell);

		expect(findings).toStrictEqual([
			{ file: "packages/events/package.json", message: expect.stringContaining("runtime piece"), subject: "@shivaedev/events" },
			{ file: "packages/quality/package.json", message: expect.stringContaining("tooling package"), subject: "@shivaedev/quality" },
		]);
	},
);
