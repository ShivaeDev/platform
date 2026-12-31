import { Deferred, Effect, Queue } from "effect";
import { browserDraftStorage } from "@shivaedev/client/adapters/browserDraftStorage.ts";
import { type DraftFiles, type DraftStorage, DraftStorageProvider } from "@shivaedev/client/DraftStorage.ts";

function openWindow() {
	return Effect.runSync(DraftStorageProvider.pipe(Effect.provide(browserDraftStorage)));
}

function drafts() {
	return Object.keys(globalThis.localStorage).map((key) => ({ key, raw: globalThis.localStorage.getItem(key) ?? "" }));
}

// Files wait beside a form that the photos package draws, and its stories tell of them.
export const noFiles: DraftFiles = { getItem: () => undefined, keys: () => [], removeItem: () => undefined, setItem: () => undefined };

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
		finishesTheSlowWrite: (writes: number) => Effect.andThen(Deferred.succeed(slow, undefined), Queue.takeN(written, writes)),
		slowsDownTheNextWrite: () => {
			slowsDown = true;
		},
		spoils: () => {
			for (const { key, raw } of drafts()) {
				globalThis.localStorage.setItem(key, raw.slice(0, 40));
			}
		},
		storage,
		stored: () =>
			drafts()
				.map(({ raw }) => raw)
				.join("\n") || undefined,
	};
}
