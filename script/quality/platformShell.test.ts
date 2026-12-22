import { expect } from "vitest";
import { platformShell } from "#quality/platformShell.ts";
import { repositoryHas, ruleKit } from "#quality/test-support/ruleKit.ts";

function manifest(folder: string, fields: Readonly<Record<string, unknown>> = {}) {
	return { content: JSON.stringify({ name: `@shivaedev/${folder}`, ...fields }), path: `packages/${folder}/package.json` };
}

ruleKit.it(
	"platform carries every published runtime package, and no tooling or private one",
	[
		repositoryHas(
			{ content: JSON.stringify({ name: "workspace" }), path: "package.json" },
			{ content: JSON.stringify({ name: "@shivaedev/starter" }), path: "examples/starter/package.json" },
			manifest("platform", {
				dependencies: { "@shivaedev/draft": "workspace:*", "@shivaedev/quality": "workspace:*", "@shivaedev/sql": "workspace:*" },
			}),
			manifest("build"),
			manifest("draft", { private: true }),
			manifest("events"),
			manifest("plan", { private: true }),
			manifest("quality"),
			manifest("sql"),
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
