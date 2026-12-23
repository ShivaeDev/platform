import { RegistryContext } from "@effect/atom-react";
import type { Layer } from "effect";
import type * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { createElement, type ReactNode, useEffect, useState } from "react";
import { LiveConnection } from "@shivaedev/contract/automaticLive.ts";
import { liveBindings } from "@shivaedev/contract/composeBindings.ts";
import type { QueryStorageProvider } from "@shivaedev/contract/QueryStorage.ts";
import { useStoredQueries } from "#client/adapters/useStoredQueries.ts";
import { RecheckContext } from "#client/RecheckContext.ts";
import { registerSessionRecheck } from "#sessionRecheck.ts";
import { useLatestCallback } from "#useLatestCallback.ts";

interface Owned<TClient> {
	readonly client: TClient;
	mounted: number;
	readonly registry: AtomRegistry.AtomRegistry;
}
interface Connection<TSession, TClient> {
	readonly connect: (session: TSession, registry: AtomRegistry.AtomRegistry) => TClient;
	readonly session: TSession;
}
function owning<TSession, TClient>(connection: Connection<TSession, TClient>, identity: string | undefined): Owned<TClient> {
	const registry = AtomRegistry.make({ "defaultIdleTTL": 400 });
	const { connect, session: initialSession } = connection;
	let client: { readonly value: TClient } | undefined;
	return {
		get client() {
			client ??= { value: connect(initialSession, registry) };
			for (const binding of liveBindings(client.value)) {
				const session = binding[LiveConnection].identity;
				if (session !== undefined) {
					registry.set(session, identity);
				}
			}
			return client.value;
		},
		mounted: 0,
		registry,
	};
}
interface SessionGenerationProps<TSession, TClient> {
	readonly children: (client: TClient) => ReactNode;
	readonly connect: (session: TSession, registry: AtomRegistry.AtomRegistry) => TClient;
	readonly identity: string | undefined;
	readonly persist?: Layer.Layer<QueryStorageProvider> | undefined;
	readonly recheck: () => void;
	readonly session: TSession;
	readonly warm?: ((client: TClient) => readonly Atom.Atom<unknown>[]) | undefined;
}
export function SessionGeneration<TSession, TClient>({
	session,
	connect,
	recheck,
	children,
	identity,
	persist,
	warm,
}: SessionGenerationProps<TSession, TClient>): ReactNode {
	const recheckLatest = useLatestCallback(recheck);
	const [connection] = useState(() => ({ connect, session }));
	const [owned, own] = useState(() => owning(connection, identity));
	useEffect(() => registerSessionRecheck(owned.registry, recheckLatest), [owned, recheckLatest]);
	useEffect(() => {
		owned.mounted += 1;
		// The session keeps its connection on a page that reads nothing, so the next page or save waits for no handshake.
		const releases = liveBindings(owned.client).map((binding) => owned.registry.mount(binding[LiveConnection].connection));
		return () => {
			for (const release of releases) {
				release();
			}
			owned.mounted -= 1;
			queueMicrotask(() => {
				if (owned.mounted > 0) {
					return;
				}
				owned.registry.dispose();
				own((current) => (current === owned ? owning(connection, identity) : current));
			});
		};
	}, [identity, owned, connection]);
	const ready = useStoredQueries(owned.registry, persist, identity);
	useEffect(() => {
		const releases = ready ? warm?.(owned.client).map((query) => owned.registry.mount(query)) : undefined;
		return () => {
			for (const release of releases ?? []) {
				release();
			}
		};
	}, [owned, ready, warm]);
	return createElement(
		RecheckContext.Provider,
		{ value: recheckLatest },
		createElement(RegistryContext.Provider, { value: owned.registry }, ready ? children(owned.client) : null),
	);
}
