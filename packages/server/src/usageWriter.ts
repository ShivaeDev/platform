import { Effect, Layer, Queue } from "effect";
import { UsageRepository } from "@shivaedev/admin/server/usage/Repository.ts";
import { recordUsage, type Use } from "@shivaedev/admin/server/usage/record.ts";
import { WaitingUses } from "#WaitingUses.ts";

function write(uses: readonly Use[]) {
	return recordUsage(uses).pipe(Effect.ignore({ log: "Error", message: "What people used was not counted" }));
}

export const usageWriter = Layer.effectDiscard(
	Effect.gen(function* () {
		const waiting = yield* WaitingUses;
		if (waiting === undefined) {
			return;
		}
		yield* Effect.addFinalizer(() => Queue.clear(waiting).pipe(Effect.flatMap(write), Effect.interruptible, Effect.timeoutOption("5 seconds")));
		// A page opens several queries at once, so a short wait makes one write of them.
		yield* Queue.takeAll(waiting).pipe(Effect.flatMap(write), Effect.andThen(Effect.sleep("5 seconds")), Effect.forever, Effect.forkScoped);
	}),
).pipe(Layer.merge(UsageRepository.layer));
