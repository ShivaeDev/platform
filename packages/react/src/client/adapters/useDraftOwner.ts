import { Clock, Effect, type Layer, Option, Semaphore } from "effect";
import { useCallback, useEffect, useState } from "react";
import type { QueryStorageProvider } from "@shivaedev/contract/QueryStorage.ts";
import { browserDraftStorage } from "@shivaedev/form/adapters/browserDraftStorage.ts";
import { clearDrafts, type DraftSession, draftSession } from "@shivaedev/form/adapters/draftSession.ts";
import { type DraftPersistence, DraftStorageProvider } from "@shivaedev/form/persistence.ts";

type Persist = Layer.Layer<QueryStorageProvider> | undefined;

// The app's storage Layer may also say where drafts go, as a desktop app does. Otherwise they stay in the browser.
const provider = Effect.flatMap(Effect.serviceOption(DraftStorageProvider), (given) =>
	Option.isSome(given) ? Effect.succeed(given.value) : Effect.provide(DraftStorageProvider, browserDraftStorage),
);

function openDrafts(persist: Persist): DraftPersistence {
	const opened = Effect.runSync(Effect.cached(persist === undefined ? provider : Effect.provide(provider, persist)));
	const clock = Effect.runSync(Clock.Clock);
	return { now: () => clock.currentTimeMillisUnsafe(), queue: Semaphore.makeUnsafe(1), storage: () => Effect.map(opened, (open) => open()) };
}

export interface DraftOwner {
	readonly current: DraftSession | undefined;
	readonly drop: () => void;
}

export function useDraftOwner(persist: Persist, id: string | undefined, pending: boolean): DraftOwner {
	const [drafts] = useState(() => openDrafts(persist));
	function sessionOf(owner: string | undefined) {
		return owner === undefined ? undefined : draftSession(owner, drafts);
	}
	const [current, hold] = useState(() => sessionOf(id));
	if (current?.id !== id) {
		hold(sessionOf(id));
	}
	useEffect(() => {
		// While nobody knows yet who is signed in, every draft stays.
		if (pending) {
			return;
		}
		if (current === undefined) {
			clearDrafts(drafts);
		} else {
			current.sweep();
		}
	}, [current, drafts, pending]);
	return { current, drop: useCallback(() => current?.drop(), [current]) };
}
