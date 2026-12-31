import { Array as Arr, Effect, Layer, Logger, Queue } from "effect";
import { recordError, type SeenError } from "@shivaedev/admin/server/appErrors.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { ErrorLines } from "#errorLines.ts";

export function errorWriter<E, R>(onNews: Effect.Effect<unknown, E, R>) {
	const record = Effect.fnUntraced(function* (same: Arr.NonEmptyReadonlyArray<SeenError>) {
		const { isNews } = yield* recordError({ ...Arr.lastNonEmpty(same), firstAt: Arr.headNonEmpty(same).at, times: same.length });
		if (isNews) {
			yield* onNews;
		}
	}, transact());
	function write(lines: readonly SeenError[]) {
		return Effect.forEach(Object.values(Arr.groupBy(lines, ({ kind }) => kind)), (same) => Effect.ignoreCause(record(same), { log: "Warn" }), {
			discard: true,
		});
	}
	return Layer.effectDiscard(
		Effect.gen(function* () {
			const lines = yield* ErrorLines;
			yield* Effect.addFinalizer(() => Queue.clear(lines).pipe(Effect.flatMap(write), Effect.interruptible, Effect.timeoutOption("5 seconds")));
			yield* Queue.takeAll(lines).pipe(Effect.flatMap(write), Effect.forever, Effect.forkScoped);
		}).pipe(
			// Without a logger the warning about a failed write goes nowhere, so it cannot record itself.
			Effect.provideService(Logger.CurrentLoggers, new Set()),
		),
	);
}
