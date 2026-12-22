import { Deferred, Effect, Queue } from "effect";
import { browserDraftStorage } from "#adapters/browserDraftStorage.ts";
import { type DraftStorage, DraftStorageProvider } from "#persistence.ts";

export const DRAFT_KEY = "order";

function openWindow() {
	return Effect.runSync(DraftStorageProvider.pipe(Effect.provide(browserDraftStorage)));
}

// A browser that has stored nothing yet, with the order in one of its windows.
export function browser() {
	globalThis.localStorage.clear();
	const open = openWindow();
	const written = Effect.runSync(Queue.unbounded<void>());
	const slow = Deferred.makeUnsafe<void>();
	let slowsDown = false;
	function storage(): DraftStorage {
		const real = open();
		return {
			...real,
			setItem: (key, value, expected) => {
				const writes = Effect.sync(() => {
					real.setItem(key, value, expected);
					Queue.offerUnsafe(written, undefined);
				});
				const waits = slowsDown;
				slowsDown = false;
				return waits ? Effect.andThen(Deferred.await(slow), writes) : writes;
			},
		};
	}
	return {
		// happy-dom announces no change to other windows, so this one has not heard yet of what is typed in the other.
		anotherWindow: openWindow(),
		// Both the slow write and the one that waited behind it have reached the storage.
		finishesTheSlowWrite: Effect.andThen(Deferred.succeed(slow, undefined), Queue.takeN(written, 2)),
		slowsDownTheNextWrite: () => {
			slowsDown = true;
		},
		storage,
		stored: () => globalThis.localStorage.getItem(DRAFT_KEY) ?? undefined,
	};
}
