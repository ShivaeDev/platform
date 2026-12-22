import { Effect, Fiber } from "effect";
import { TestClock } from "effect/testing";
import { untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";

// The host tries to publish a save's changes three times, and the story's clock passes the two waits between the attempts.
export const untilPublicationGivesUp = Effect.fnUntraced(function* <A, E, R>(
	saving: Effect.Effect<A, E, R>,
	afterTheFirstAttempt: Effect.Effect<void>,
) {
	const saved = yield* Effect.forkChild(saving);
	yield* untilTimer("50 millis");
	yield* afterTheFirstAttempt;
	yield* TestClock.adjust("50 millis");
	yield* untilTimer("100 millis");
	yield* TestClock.adjust("100 millis");
	return yield* Fiber.join(saved);
});
