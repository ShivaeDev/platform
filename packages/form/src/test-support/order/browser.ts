import { Deferred, Effect, Queue } from "effect";
import type { DraftStorage } from "#persistence.ts";

export const DRAFT_KEY = "order";

// One browser: its tabs share what is stored, and each hears what the others store.
export function browser() {
	const stored = new Map<string, string>();
	const tabs = new Set<Set<(value: string | null) => void>>();
	const written = Effect.runSync(Queue.unbounded<void>());
	const slow = Deferred.makeUnsafe<void>();
	let slowsDown = false;
	function openTab(): DraftStorage {
		const listeners = new Set<(value: string | null) => void>();
		tabs.add(listeners);
		function tellOthers(value: string | null) {
			for (const other of tabs) {
				if (other !== listeners) {
					for (const listener of other) {
						listener(value);
					}
				}
			}
		}
		return {
			getItem: (key) => stored.get(key) ?? null,
			removeItem: (key, expected) => {
				if (stored.get(key) === expected) {
					stored.delete(key);
					tellOthers(null);
				}
			},
			setItem: (key, value, expected) => {
				const writes = Effect.sync(() => {
					if (expected === undefined || stored.get(key) === expected) {
						stored.set(key, value);
						tellOthers(value);
					}
					Queue.offerUnsafe(written, undefined);
				});
				const waits = slowsDown;
				slowsDown = false;
				return waits ? Effect.andThen(Deferred.await(slow), writes) : writes;
			},
			subscribe: (_key, listener) => {
				listeners.add(listener);
				return () => listeners.delete(listener);
			},
		};
	}
	return {
		// Both the slow write and the one that waited behind it have reached the storage.
		finishesTheSlowWrite: Effect.andThen(Deferred.succeed(slow, undefined), Queue.takeN(written, 2)),
		openTab,
		slowsDownTheNextWrite: () => {
			slowsDown = true;
		},
		stored,
	};
}
