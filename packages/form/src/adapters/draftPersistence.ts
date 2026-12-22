import { Clock, Effect, Semaphore } from "effect";
import { type DraftPersistence, DraftStorageProvider } from "#persistence.ts";

export const draftPersistence = Effect.gen(function* () {
	const storage = yield* DraftStorageProvider;
	const clock = yield* Clock.Clock;
	const persistence: DraftPersistence = { now: () => clock.currentTimeMillisUnsafe(), queue: yield* Semaphore.make(1), storage };
	return persistence;
});
