import { Duration, Effect, Random } from "effect";
import { TestClock } from "effect/testing";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { backoff } from "#backoff.ts";

export const retries = storyKit({
	clock: "test",
	create: () => Effect.succeed({ attempts: 0, draw: 0.5 }),
	name: "Retry backoff",
	stages: ["randomness"],
	verbs: (state, story) => ({
		attempts: () => Effect.sync(() => state.attempts),
		failingCallRetries: (first: Duration.Input, maximum: Duration.Input) => {
			story.tell(
				`a call that keeps failing retries on a backoff from ${Duration.format(Duration.fromInputUnsafe(first))} up to ${Duration.format(Duration.fromInputUnsafe(maximum))}`,
			);
			const random = Random.Random.of({ nextDoubleUnsafe: () => state.draw, nextIntUnsafe: () => 0 });
			const call = Effect.suspend(() => {
				state.attempts += 1;
				return Effect.fail("unreachable");
			});
			return call.pipe(Effect.retry(backoff(first, maximum)), Effect.provideService(Random.Random, random), Effect.forkScoped, Effect.asVoid);
		},
		waitsPass: (...waits: readonly Duration.Input[]) =>
			Effect.forEach(
				waits,
				(wait) => {
					story.tell(`a wait of ${Duration.format(Duration.fromInputUnsafe(wait))} passes`);
					return untilTimer(wait).pipe(Effect.andThen(TestClock.adjust(wait)));
				},
				{ discard: true },
			),
	}),
});

export const lowestDraw = retries.trait("randomness", "Effect's random source draws its lowest value", (state) =>
	Effect.sync(() => {
		state.draw = 0;
	}),
);

export const highestDraw = retries.trait("randomness", "Effect's random source draws its highest value", (state) =>
	Effect.sync(() => {
		state.draw = 1;
	}),
);
