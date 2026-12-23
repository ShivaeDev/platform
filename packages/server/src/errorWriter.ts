import { Array as Arr, Effect, Layer, Logger, Queue } from "effect";
import { recordError, type SeenError } from "@shivaedev/admin/server/appErrors.ts";
import { ErrorLines } from "#errorLines.ts";

function write(lines: readonly SeenError[]) {
	return Effect.forEach(
		Object.values(Arr.groupBy(lines, ({ kind }) => kind)),
		(same) => Effect.ignoreCause(recordError({ ...Arr.lastNonEmpty(same), firstAt: Arr.headNonEmpty(same).at, times: same.length })),
		{ discard: true },
	);
}

export const errorWriter = Layer.effectDiscard(
	Effect.gen(function* () {
		const lines = yield* ErrorLines;
		yield* Effect.addFinalizer(() => Queue.clear(lines).pipe(Effect.flatMap(write), Effect.interruptible, Effect.timeoutOption("5 seconds")));
		yield* Queue.takeAll(lines).pipe(Effect.flatMap(write), Effect.forever, Effect.forkScoped);
	}).pipe(
		// Without a logger a failed write cannot record itself.
		Effect.provideService(Logger.CurrentLoggers, new Set()),
	),
);
