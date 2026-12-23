import { effectBoundary } from "#rules/effect/boundary.ts";
import { unusedCode } from "#rules/unusedCode.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const DEFINE_SCRIPT = 'import { defineScript } from "@shivaedev/script/adapters/defineScript.ts";';

const SCRIPTS = {
	"package.json": '{ "name": "app", "type": "module", "dependencies": { "@effect/platform-node": "*", "@shivaedev/script": "*", "effect": "*" } }',
	"script/exported.ts": `${DEFINE_SCRIPT}
import { greeting } from "./exportedGreeting.ts";
export const greet = defineScript(import.meta, { run: () => greeting });`,
	"script/exportedGreeting.ts": "export const greeting = 1;",
	"script/guarded.ts": `import { greeting } from "./guardedGreeting.ts";
if (import.meta.main) { console.log(greeting); }`,
	"script/guardedGreeting.ts": "export const greeting = 1;",
	"script/homemade.ts": `// reported
function defineScript() { return 1; }
defineScript();`,
	"script/plain.ts": `${DEFINE_SCRIPT}
import { Effect } from "effect";
import { greeting } from "./plainGreeting.ts";
defineScript(import.meta, { run: () => greeting });
Effect.runSync(Effect.void);`,
	"script/plainGreeting.ts": "export const greeting = 1;",
	"script/running.ts": `import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import { greeting } from "./runningGreeting.ts";
NodeRuntime.runMain(greeting);`,
	"script/runningGreeting.ts": "export const greeting = 1;",
	"script/waiting.ts": `// reported
${DEFINE_SCRIPT}
export function start() { return defineScript(import.meta, {}); }`,
};

ruleStory.it(
	"a script that starts itself counts as used with everything it imports, and one that only could start is reported",
	[repositoryShows(SCRIPTS)],
	function* ({ check, marked }) {
		yield* check(unusedCode);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SCRIPTS));
	},
);

ruleStory.it("effect/boundary accepts a runner in a script that starts itself", [repositoryShows(SCRIPTS)], function* ({ check, findings }) {
	yield* check(effectBoundary);

	yield* assertThat(yield* findings(), (actual) => actual.toEqual([]));
});
