import { expect } from "vitest";
import { noLimitImports } from "@shivaedev/quality/rules/stories/noLimitImports.ts";
import { inStory } from "@shivaedev/quality/testing/storySpecFiles.ts";
import { repositoryHas, ruleKit } from "#quality/test-support/ruleKit.ts";

ruleKit.it(
	"a spec cannot load implementation caps through literal dynamic limits imports",
	[
		repositoryHas({
			content: [
				[
					'export {}; const { MAX_ITEMS } = await import("./limits.ts");',
					'const { MAX_ITEMS: cap } = await (import("#limits.ts"));',
					'async function run() { const { "MAX_JOBS": jobs, ["MAX_SIZE"]: size } = await import(`./limits.ts`); }',
					'const limits = await import("./limits.ts"); limits.MAX_ITEMS;',
				].join("\n"),
				inStory(""),
			].join("\n"),
			path: "src/orders.spec.ts",
		}),
	],
	function* ({ check }) {
		const findings = yield* check(noLimitImports);
		expect(findings.map((finding) => finding.line)).toStrictEqual([1, 2, 3, 3, 4]);
	},
);

ruleKit.it(
	"dynamic imports may load observations and app source may use its caps",
	[
		repositoryHas(
			{
				content: [
					'const { itemSchema: MAX_FIELDS_ALIAS } = await import("./limits.ts"); const { MAX_FIELDS } = await import("./schemas.ts");',
					inStory(""),
				].join("\n"),
				path: "src/orders.spec.ts",
			},
			{ content: 'const { MAX_ITEMS } = await import("./limits.ts");', path: "src/orders.ts" },
		),
	],
	function* ({ check }) {
		expect(yield* check(noLimitImports)).toStrictEqual([]);
	},
);
