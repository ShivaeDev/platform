import { storySpecs } from "#rules/stories/specs.ts";
import { markedLines } from "#test/markedLines.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { ordersPackage } from "#test/unitFiles.ts";
import { assertThat } from "#testing/assertThat.ts";
import { PURE_REPAIR } from "#units/runtime.ts";

const RUNNING = [
	'import { Effect } from "effect";\nconst total = Effect.succeed(1);\nEffect.runSync(total); // reported\nEffect.runPromise(total);',
	'import { Effect } from "effect";\nEffect["runPromiseExit"](program); // reported',
	'import { Effect } from "effect";\nconst run = Effect.runFork; // reported\nrun(program);',
	'import { Effect } from "effect";\nprograms.map(Effect.runPromise); // reported',
	'import { Effect as E } from "effect";\nE.runCallback(program); // reported',
	'import * as E from "effect";\nE.Effect.runPromise(program); // reported',
	'import * as E from "effect/Effect";\nE.runSyncExit(program); // reported',
	'import { runPromise as execute } from "effect/Effect"; // reported\nexecute(program);',
	'import { it as test } from "@effect/vitest";\ntest.effect("works", () => program); // reported',
	'import { Clock as Time } from "effect"; // reported\nTime.currentTimeMillis;',
	'import * as E from "effect";\nE.Clock.currentTimeMillis; // reported',
	'import { currentTimeMillis as now } from "effect/Clock"; // reported\nnow;',
	'import * as Time from "effect/testing/TestClock"; // reported\nTime.make();',
	'import * as Testing from "effect/testing";\nTesting.TestClock.adjust(1); // reported',
	'import "effect/Clock"; // reported',
	'export * from "effect/TestClock"; // reported',
	'export { runSync as check } from "effect/Effect"; // reported',
].map((content, index) => ({ content, path: `src/running${index}.unit.test.ts` }));

const PURE = {
	content: `import type { Clock, Effect } from "effect";
import { type TestClock } from "effect/testing";
import type * as Time from "effect/Clock";
import { Clock as Hands } from "./clock.ts";
export type { Clock } from "effect";
export { type runSync } from "effect/Effect";
export type { check } from "./checkRule.ts";
type Program = Effect.Effect<void, Time.Clock, TestClock>;
Hands.currentTimeMillis;
// Effect.runSync(program);
const note = "Effect.runPromise(program)";
`,
	path: "src/pure.unit.test.ts",
};

const CLOCK = { content: "export const Clock = { currentTimeMillis: 1 };", path: "src/clock.ts" };

const CHECK_RULE = {
	content: 'import { Effect } from "effect";\nconst execute = (program) => Effect.runPromise(program);\nexport { execute as check };',
	path: "src/checkRule.ts",
};

ruleStory.it(
	"tests/story-specs reports the first place a unit test runs an Effect or takes its clock, by any name, and accepts types, text and lookalikes",
	[repositoryHas(ordersPackage, CLOCK, CHECK_RULE, PURE, ...RUNNING)],
	function* ({ check, locations }) {
		yield* check(storySpecs);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(markedLines(PURE, ...RUNNING).toSorted()));
	},
);

ruleStory.it(
	"tests/story-specs names the chain from a unit test's first import that reaches a runner, even when a later import has a shorter one",
	[
		repositoryHas(
			ordersPackage,
			CHECK_RULE,
			{ content: 'export * from "./middle.ts";', path: "src/early.ts" },
			{ content: 'export { check as verify } from "./checkRule.ts";', path: "src/middle.ts" },
			{ content: 'import { verify } from "./early.ts";\nimport "./checkRule.ts";', path: "src/orders.unit.test.ts" },
		),
	],
	function* ({ check }) {
		const findings = yield* check(storySpecs);

		yield* assertThat(findings, (actual) =>
			actual.toEqual([
				{
					file: "src/orders.unit.test.ts",
					line: 1,
					message: `This \`.unit\` test reaches \`Effect.runPromise\` through \`src/early.ts -> src/middle.ts -> src/checkRule.ts:2\`. ${PURE_REPAIR}`,
				},
			]),
		);
	},
);
