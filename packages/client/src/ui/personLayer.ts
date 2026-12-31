import { Context, Effect, Layer, Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type * as Reactivity from "effect/reactivity/Reactivity";
import { queryPersistence } from "@shivaedev/contract/adapters/queryPersistence.ts";
import { clearStoredQueries, openStoredQueries } from "@shivaedev/contract/adapters/storedQueryAccess.ts";
import { LiveConnection } from "@shivaedev/contract/automaticLive.ts";
import { CommandRefused } from "@shivaedev/contract/CommandRefused.ts";
import { liveBindings } from "@shivaedev/contract/composeBindings.ts";
import type { ContractsClient } from "@shivaedev/contract/makeClient.ts";
import { storedQueries } from "@shivaedev/contract/storedQueries.ts";
import { isUnauthorized } from "@shivaedev/errors/taxonomy.ts";
import { draftSession } from "#adapters/draftSession.ts";
import { deviceStorage } from "#deviceStorage.ts";
import { pageHidden } from "#pageHidden.ts";
import type { AppPart } from "#ui/AppPart.ts";
import { clientServices } from "#ui/clientServices.ts";
import type { AppClient } from "#ui/connect.ts";
import { type LookOfReads, lookOfReads } from "#ui/look.ts";
import { PersonDrafts, pageDrafts } from "#ui/PersonDrafts.ts";
import { sessionWatch } from "#ui/refusedSession.ts";
import { PageRegistry, refusedSession, type VisitorAuth } from "#ui/visitor.ts";

export interface PersonServices {
	readonly auth: VisitorAuth;
	readonly client: AppClient;
	readonly onConnect?: ((registry: AtomRegistry.AtomRegistry) => void) | undefined;
	readonly parts: readonly AppPart[];
}

function connects({ client }: PersonServices, registry: AtomRegistry.AtomRegistry, person: string) {
	for (const binding of liveBindings(client)) {
		const { connection, identity } = binding[LiveConnection];
		if (identity !== undefined) {
			registry.set(identity, person);
		}
		registry.mount(connection);
	}
}

// The server knows an open connection by the session it began with, so once the session is known again a new connection carries it.
function renews({ client }: PersonServices, registry: AtomRegistry.AtomRegistry) {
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

function sessionNow({ auth: { session } }: PersonServices, page: AtomRegistry.AtomRegistry) {
	return Option.getOrNull(AsyncResult.value(page.get(session.atom)));
}

function watches(services: PersonServices, registry: AtomRegistry.AtomRegistry, page: AtomRegistry.AtomRegistry, person: string) {
	const { session } = services.auth;
	const sharedCheck = Effect.suspend(() =>
		page.get(session.atom).waiting ? AtomRegistry.getResult(page, session.atom, { suspendOnWaiting: true }) : session.refresh,
	).pipe(Effect.provideService(AtomRegistry.AtomRegistry, page));
	const recheck = Effect.flatMap(sharedCheck, (answer) => (answer?.user.id === person ? renews(services, registry) : Effect.interrupt));
	registry.set(sessionWatch, {
		recheck,
		refusedAgain: () => page.set(refusedSession, sessionNow(services, page)?.session.id),
	});
	return (error: unknown) =>
		isUnauthorized(error) ? Effect.asVoid(Effect.forkDetach(Effect.ignore(recheck), { startImmediately: true })) : Effect.void;
}

export function personLayer(
	services: PersonServices,
	person: string,
	look: LookOfReads,
): Layer.Layer<AtomRegistry.AtomRegistry | ContractsClient | Reactivity.Reactivity, never, PageRegistry> {
	const { client, onConnect, parts } = services;
	return Layer.effectContext(
		Effect.gen(function* () {
			const page = yield* PageRegistry;
			const device = page.get(deviceStorage);
			function isStillThere() {
				return sessionNow(services, page)?.user.id === person;
			}
			const drafts = yield* Effect.acquireRelease(
				Effect.sync(() => draftSession(person, page.get(pageDrafts))),
				({ drop }) => Effect.sync(() => isStillThere() || drop()),
			);
			drafts.sweep();
			const registry = yield* Effect.acquireRelease(
				Effect.sync(() => AtomRegistry.make({ "defaultIdleTTL": 400 })),
				(open) =>
					Effect.suspend(() => {
						open.dispose();
						// The last answers may have reached the device after the check that ended the session had cleared it.
						return isStillThere() ? Effect.void : Effect.provide(clearStoredQueries(person), device);
					}),
			);
			registry.set(lookOfReads, look);
			connects(services, registry, person);
			const heard = watches(services, registry, page, person);
			onConnect?.(registry);
			registry.set(storedQueries, yield* Effect.provide(openStoredQueries(person), device));
			registry.mount(queryPersistence);
			registry.subscribe(pageHidden, (hidden) => hidden && registry.get(queryPersistence)?.flush());
			registry.mount(client.hostPage);
			for (const query of parts.flatMap(({ warm }) => warm ?? [])) {
				registry.mount(query);
			}
			const context = yield* Effect.provideService(clientServices(client), AtomRegistry.AtomRegistry, registry);
			return context.pipe(Context.add(CommandRefused, heard), Context.add(PersonDrafts, drafts));
		}),
	);
}
