import { expect } from "vitest";
import { effectBoundary } from "#rules/effect/boundary.ts";
import { unusedCode } from "#rules/unusedCode.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";

const DEFINE_SCRIPT = 'import { defineScript } from "@shivaedev/script/adapters/defineScript.ts";';
const RUN_MAIN = 'import * as NodeRuntime from "@effect/platform-node/NodeRuntime";';

function repository(script: string) {
	return repositoryHas(
		{
			content: JSON.stringify({ dependencies: { "@effect/platform-node": "*", "@shivaedev/script": "*" }, name: "app", type: "module" }),
			path: "package.json",
		},
		{ content: `${script}\n`, path: "script/greet.ts" },
		{ content: "export const greeting = 1;\n", path: "script/greeting.ts" },
	);
}

const USES_GREETING = 'import { greeting } from "./greeting.ts";';

for (const [start, script] of [
	["a top-level defineScript", `${DEFINE_SCRIPT}\n${USES_GREETING}\ndefineScript(import.meta, { run: () => greeting });`],
	["an exported defineScript", `${DEFINE_SCRIPT}\n${USES_GREETING}\nexport const greet = defineScript(import.meta, { run: () => greeting });`],
	["a top-level runMain", `${RUN_MAIN}\n${USES_GREETING}\nNodeRuntime.runMain(greeting);`],
	["an import.meta.main guard", `${USES_GREETING}\nif (import.meta.main) {\n\tconsole.log(greeting);\n}`],
] as const) {
	ruleStory.it(`code/unused counts a script with ${start}, and what it imports, as used`, [repository(script)], function* ({ check }) {
		const findings = yield* check(unusedCode);

		expect(findings.filter(({ subject }) => subject?.startsWith("files:"))).toStrictEqual([]);
	});
}

for (const [helper, script] of [
	["calls defineScript inside a function", `${DEFINE_SCRIPT}\nexport function start() {\n\treturn defineScript(import.meta, {});\n}`],
	["defines its own defineScript", "function defineScript() {\n\treturn 1;\n}\ndefineScript();"],
] as const) {
	ruleStory.it(`code/unused still reports a file that ${helper}`, [repository(script)], function* ({ check }) {
		const findings = yield* check(unusedCode);

		expect(findings.map(({ subject }) => subject)).toContain("files:script/greet.ts");
	});
}

ruleStory.it(
	"effect/boundary accepts a runner in a script that starts through defineScript",
	[
		repository(
			`import { Effect } from "effect";\n${DEFINE_SCRIPT}\nexport const greet = defineScript(import.meta, {});\nEffect.runSync(Effect.void);`,
		),
	],
	function* ({ check }) {
		const findings = yield* check(effectBoundary);

		expect(findings).toStrictEqual([]);
	},
);
