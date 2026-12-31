import { RegistryContext } from "@effect/atom-react";
import { Effect, type Layer } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { createElement, type ReactNode, useEffect, useMemo, useState } from "react";
import { registerSessionRecheck } from "@shivaedev/client/sessionRecheck.ts";
import { LiveConnection } from "@shivaedev/contract/automaticLive.ts";
import { liveBindings } from "@shivaedev/contract/composeBindings.ts";
import { useStoredQueries } from "#client/adapters/useStoredQueries.ts";
import type { AppConnection, ClientApp } from "#client/app.ts";
import type { RegisteredSession } from "#client/module.ts";
import { RecheckContext, type SharedRecheck } from "#client/RecheckContext.ts";
import { useLatestCallback } from "#useLatestCallback.ts";

interface Owned {
	readonly client: AppConnection;
	mounted: number;
	readonly registry: AtomRegistry.AtomRegistry;
}
interface Connection {
	readonly connect: ClientApp["connect"];
	readonly session: RegisteredSession;
}
function owning(connection: Connection, identity: string | undefined): Owned {
	const registry = AtomRegistry.make({ "defaultIdleTTL": 400 });
	const { connect, session: initialSession } = connection;
	let client: { readonly value: AppConnection } | undefined;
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
function renew({ client, registry }: Owned) {
	return Effect.forEach(
		liveBindings(client),
		(binding) => {
			const { renewal } = binding[LiveConnection];
			registry.set(renewal, undefined);
			return AtomRegistry.getResult(registry, renewal, { suspendOnWaiting: true });
		},
		{ concurrency: "unbounded", discard: true },
	);
}
interface SessionGenerationProps extends ClientApp, Connection {
	readonly children: (client: AppConnection) => ReactNode;
	readonly device: Layer.Layer<never>;
	readonly identity: string | undefined;
	readonly recheck: SharedRecheck["answer"];
}
export function SessionGeneration({ session, connect, recheck, children, identity, device, warm }: SessionGenerationProps): ReactNode {
	const [connection] = useState(() => ({ connect, session }));
	const [owned, own] = useState(() => owning(connection, identity));
	// The server knows an open connection by the session it began with, so once the session is known again a new connection carries it.
	const renewing = useMemo(
		() => Effect.tap(recheck, (answered) => (answered?.user.id === identity ? renew(owned) : Effect.void)),
		[identity, owned, recheck],
	);
	const recheckLatest = useLatestCallback(() => {
		Effect.runFork(Effect.ignore(renewing));
	});
	const shared = useMemo(() => ({ answer: renewing, ask: recheckLatest }), [recheckLatest, renewing]);
	useEffect(() => registerSessionRecheck(owned.registry, renewing), [owned, renewing]);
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
	const ready = useStoredQueries(owned.registry, device, identity);
	useEffect(() => {
		const releases = ready ? warm(owned.client).map((query) => owned.registry.mount(query)) : undefined;
		return () => {
			for (const release of releases ?? []) {
				release();
			}
		};
	}, [owned, ready, warm]);
	return createElement(
		RecheckContext.Provider,
		{ value: shared },
		createElement(RegistryContext.Provider, { value: owned.registry }, ready ? children(owned.client) : null),
	);
}
