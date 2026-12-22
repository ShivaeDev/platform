import { Context, Effect, Layer } from "effect";
import { MinimumLogLevel } from "effect/References";
import * as Reactivity from "effect/reactivity/Reactivity";
import { type LogRecorder, logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { postgresLayer, testDatabase } from "#test/postgres.ts";
import { withDatabaseClock } from "#test/withDatabaseClock.ts";

// Engines reach the story's recorder through the environment, because the per-story layer is the one place it is acquired.
export class StoryLogs extends Context.Service<StoryLogs, LogRecorder>()("@shivaedev/sql/test/StoryLogs") {}

const recorded = Layer.unwrap(
	Effect.map(logRecorder, (recorder) => Layer.mergeAll(Layer.succeed(StoryLogs, recorder), recorder.layer, Layer.succeed(MinimumLogLevel, "Debug"))),
);

const perStory = Layer.merge(Reactivity.layer, recorded);

export const onPostgres = {
	around: <A, E, R>(effect: Effect.Effect<A, E, R>) => Effect.provide(withDatabaseClock(effect), Layer.fresh(perStory)),
	clock: "test",
	layer: Layer.merge(postgresLayer, perStory),
	runIf: testDatabase,
} as const;
