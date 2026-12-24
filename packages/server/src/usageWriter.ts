import { Effect, Layer, Queue } from "effect";
import { UsageRepository } from "@shivaedev/admin/server/usage/Repository.ts";
import { recordUsage, type Use } from "@shivaedev/admin/server/usage/record.ts";
import { betterAuthUserDirectory } from "@shivaedev/identity/server/better-auth/userDirectory.ts";
import type { RoleAuth } from "#AppDescription.ts";
import { WaitingUses } from "#WaitingUses.ts";

function write(uses: readonly Use[]) {
	return recordUsage(uses).pipe(Effect.ignore({ log: "Error", message: "What people used was not counted" }));
}

export function usageWriter(auth: RoleAuth) {
	const writer = Effect.gen(function* () {
		const waiting = yield* WaitingUses;
		if (waiting === undefined) {
			return;
		}
		yield* Effect.addFinalizer(() => Queue.clear(waiting).pipe(Effect.flatMap(write), Effect.interruptible, Effect.timeoutOption("5 seconds")));
		// A page opens several queries at once, so a short wait makes one write of them.
		yield* Queue.takeAll(waiting).pipe(Effect.flatMap(write), Effect.andThen(Effect.sleep("5 seconds")), Effect.forever, Effect.forkScoped);
	});
	return Layer.effectDiscard(writer).pipe(Layer.provide(betterAuthUserDirectory(auth)), Layer.merge(UsageRepository.layer));
}
