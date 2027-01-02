import { Array, Effect, Layer, Logger, Queue } from "effect";
import { recordError, type SeenError } from "@shivaedev/admin/server/appErrors.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { ErrorLines } from "#errorLines.ts";
import { queueErrorMail } from "#MailNewErrors.ts";

const record = Effect.fnUntraced(function* (same: Array.NonEmptyReadonlyArray<SeenError>) {
	const { isNews } = yield* recordError({ ...Array.lastNonEmpty(same), firstAt: Array.headNonEmpty(same).at, times: same.length });
	if (isNews) {
		yield* queueErrorMail;
	}
}, transact());

function write(lines: readonly SeenError[]) {
	return Effect.forEach(Object.values(Array.groupBy(lines, ({ kind }) => kind)), (same) => Effect.ignoreCause(record(same), { log: "Warn" }), {
		discard: true,
	});
}

export const errorWriter = Layer.effectDiscard(
	Effect.gen(function* () {
		const lines = yield* ErrorLines;
		yield* Effect.addFinalizer(() => Queue.clear(lines).pipe(Effect.flatMap(write), Effect.interruptible, Effect.timeoutOption("5 seconds")));
		yield* Queue.takeAll(lines).pipe(Effect.flatMap(write), Effect.forever, Effect.forkScoped);
	}).pipe(
		// Without a logger the warning about a failed write goes nowhere, so it cannot record itself.
		Effect.provideService(Logger.CurrentLoggers, new Set()),
	),
);
