import { Deferred, Effect, Queue } from "effect";
import type { DraftStorage } from "#persistence.ts";

export function draftStorage(now: () => number) {
	const saved = new Map<string, string>();
	const written = Effect.runSync(Queue.unbounded<void>());
	const slow = Deferred.makeUnsafe<void>();
	let slowsDown = false;
	const storage: DraftStorage = {
		getItem: (key) => saved.get(key) ?? null,
		removeItem: (key, expected) => {
			if (saved.get(key) === expected) {
				saved.delete(key);
			}
		},
		setItem: (key, value, expected) => {
			const writes = Effect.sync(() => {
				if (expected === undefined || saved.get(key) === expected) {
					saved.set(key, value);
				}
				Queue.offerUnsafe(written, undefined);
			});
			const waits = slowsDown;
			slowsDown = false;
			return waits ? Effect.andThen(Deferred.await(slow), writes) : writes;
		},
	};
	return {
		config: { key: "draft", now, storage: () => storage },
		// Both the slow write and the one that waited behind it have reached the storage.
		finishesTheSlowWrite: Effect.andThen(Deferred.succeed(slow, undefined), Queue.takeN(written, 2)),
		saved,
		slowsDownTheNextWrite: () => {
			slowsDown = true;
		},
	};
}
