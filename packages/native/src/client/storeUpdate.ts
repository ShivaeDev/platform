import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type { StoreUpdateFailed } from "#client/StoreUpdateFailed.ts";

// With inApp the update downloads while the person keeps using the app, and without it the store's page has it. The progress goes from 0
// to 1 and is missing until the store says it.
export type StoreUpdate =
	| { readonly status: "none" }
	| { readonly inApp: boolean; readonly status: "available" }
	| { readonly progress?: number; readonly status: "downloading" }
	| { readonly status: "ready" };

const NONE: StoreUpdate = { status: "none" };

let shown: StoreUpdate = NONE;
let take: Effect.Effect<void, StoreUpdateFailed> = Effect.void;
const watchers = new Set<() => void>();

function show(update: StoreUpdate) {
	shown = update;
	for (const watcher of watchers) {
		watcher();
	}
}

// What the store offers the running app. It stays "none" on the web and in an app without the storeUpdates part.
export const storeUpdate: Atom.Atom<StoreUpdate> = Atom.readable((get) => {
	function watcher() {
		get.setSelf(shown);
	}
	watchers.add(watcher);
	get.addFinalizer(() => watchers.delete(watcher));
	return shown;
});

export const updateFromStore = Atom.fn<void>()(() => Effect.suspend(() => take));

export function offerStoreUpdates(update: Effect.Effect<void, StoreUpdateFailed>) {
	return Effect.acquireRelease(
		Effect.sync(() => {
			take = update;
			return (next: StoreUpdate) => {
				if (take === update) {
					show(next);
				}
			};
		}),
		() =>
			Effect.sync(() => {
				take = Effect.void;
				show(NONE);
			}),
	);
}
