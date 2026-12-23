import { Effect, Exit, type Layer } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { useCallback, useEffect, useRef, useState } from "react";
import { queryPersistence } from "@shivaedev/contract/adapters/queryPersistence.ts";
import { clearStoredQueries, openStoredQueries } from "@shivaedev/contract/adapters/storedQueryAccess.ts";
import { type OpenedQueryStorage, storedQueries } from "@shivaedev/contract/storedQueries.ts";
import { forgetSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { pageHidden } from "#client/pageHidden.ts";

type Opened = { readonly storage: OpenedQueryStorage | undefined } | undefined;

// The first screen renders once the user's stored results seed retention, so a loader finds them as retained values.
export function useStoredQueries(registry: AtomRegistry.AtomRegistry, device: Layer.Layer<never>, identity: string | undefined): boolean {
	const [opened, open] = useState<Opened>(() => (identity === undefined ? { storage: undefined } : undefined));
	useEffect(() => {
		if (identity === undefined) {
			return;
		}
		return Effect.runCallback(openStoredQueries(identity).pipe(Effect.provide(device)), {
			onExit: (exit) => open({ storage: Exit.isSuccess(exit) ? exit.value : undefined }),
		});
	}, [device, identity]);
	if (opened?.storage !== undefined && registry.get(storedQueries) !== opened.storage) {
		registry.set(storedQueries, opened.storage);
	}
	useEffect(
		() =>
			registry.subscribe(pageHidden, (hidden) => {
				if (hidden) {
					registry.get(queryPersistence)?.flush();
				}
			}),
		[registry],
	);
	return opened !== undefined;
}

export function useStoredQueryWipes(device: Layer.Layer<never>, identity: string | undefined, pending = false) {
	const previousRef = useRef(identity);
	useEffect(() => {
		if (pending) {
			return;
		}
		const before = previousRef.current;
		previousRef.current = identity;
		if (identity !== undefined && (before === undefined || before === identity)) {
			return;
		}
		Effect.runFork(clearStoredQueries(identity === undefined ? undefined : before).pipe(Effect.provide(device)));
	}, [device, identity, pending]);
}

export function useDeviceWipe(device: Layer.Layer<never>): () => void {
	return useCallback(() => {
		Effect.runFork(Effect.provide(forgetSession, device));
	}, [device]);
}
