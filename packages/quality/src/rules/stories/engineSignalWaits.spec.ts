import { waitOnEvents } from "#rules/stories/waitOnEvents.ts";
import { eventWaits } from "#test/consumerHeuristics.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const WATCHED = 'import { untilTimer } from "@shivaedev/test-story/server/watchedClock.ts"; ';
const FIBER = 'import * as Fiber from "effect/Fiber"; ';

for (const [name, body, imports, rejected] of [
	[
		"a fiber join raced against a watched timer, repeated",
		'yield* Effect.repeat(Effect.race(Fiber.join(idle), untilTimer("1 second")), { until: (done) => done });',
		FIBER + WATCHED,
		false,
	],
	["a loop that waits for a watched timer", 'while ((yield* readState()) !== "ready") { yield* untilTimer("1 second"); }', WATCHED, false],
	["a loop that joins a fiber", 'while ((yield* readState()) !== "ready") { yield* Fiber.join(idle); }', FIBER, false],
	[
		"a loop over a local untilTimer",
		'while ((yield* readState()) !== "ready") { yield* untilTimer("1 second"); }',
		'import { untilTimer } from "#test/clock.ts"; ',
		true,
	],
	[
		"a loop over a local Fiber module",
		'while ((yield* readState()) !== "ready") { yield* Fiber.join(idle); }',
		'import * as Fiber from "#test/fiber.ts"; ',
		true,
	],
] as const) {
	ruleStory.it(
		`wait-on-events ${rejected ? "reports" : "accepts"} ${name}`,
		[repositoryHas(...eventWaits(body, "eventually", imports))],
		function* ({ check, locations }) {
			yield* check(waitOnEvents);

			yield* assertThat(yield* locations(), (actual) => actual.toEqual(rejected ? ["src/test-support/reconciliation.ts:1"] : []));
		},
	);
}
