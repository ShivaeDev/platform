import { Clock, Context, Effect, Layer, Option } from "effect";
import { KeyValueStore } from "effect/persistence";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type * as Reactivity from "effect/reactivity/Reactivity";
import { queryPersistence } from "@shivaedev/contract/adapters/queryPersistence.ts";
import { clearStoredQueries, openStoredQueries } from "@shivaedev/contract/adapters/storedQueryAccess.ts";
import { CommandRefused } from "@shivaedev/contract/CommandRefused.ts";
import { forgetSteps } from "@shivaedev/contract/lastSteps.ts";
import type { ContractsClient } from "@shivaedev/contract/makeClient.ts";
import { OnTheirWay } from "@shivaedev/contract/OnTheirWay.ts";
import { renewConnection } from "@shivaedev/contract/renewConnection.ts";
import { socketIdentity } from "@shivaedev/contract/socketIdentity.ts";
import { storedQueries } from "@shivaedev/contract/storedQueries.ts";
import { isUnauthorized } from "@shivaedev/errors/taxonomy.ts";
import type { Auth } from "#Auth.ts";
import { afterRead } from "#adapters/afterRead.ts";
import { draftSession } from "#adapters/draftSession.ts";
import { forgetThisPage } from "#adapters/inThisPage.ts";
import { deviceStorage } from "#deviceStorage.ts";
import { pageHidden } from "#pageHidden.ts";
import type { AppPart } from "#ui/AppPart.ts";
import { clientServices } from "#ui/clientServices.ts";
import type { AppClient } from "#ui/connect.ts";
import { type LookOfReads, lookOfReads } from "#ui/look.ts";
import { PersonDrafts, pageDrafts } from "#ui/PersonDrafts.ts";
import { personStore } from "#ui/personStore.ts";
import { sessionWatch } from "#ui/refusedSession.ts";
import { pageClock } from "#ui/rested.ts";
import { runningApp } from "#ui/runningApp.ts";
import { PageRegistry, refusedSession } from "#ui/visitor.ts";

export interface PersonServices {
	readonly auth: Auth;
	readonly client: AppClient;
	readonly onConnect?: ((registry: AtomRegistry.AtomRegistry) => void) | undefined;
	readonly parts: readonly AppPart[];
}

function sessionNow({ auth: { session } }: PersonServices, page: AtomRegistry.AtomRegistry) {
	return Option.getOrNull(AsyncResult.value(page.get(session.atom)));
}

// The server knows an open connection by the session it began with, so a new session of the same person needs a new connection. The
// session that the device remembers does not count, because the cookie may already be another one.
function followsSession(
	{ auth: { session }, client }: PersonServices,
	registry: AtomRegistry.AtomRegistry,
	page: AtomRegistry.AtomRegistry,
	person: string,
) {
	let known: string | undefined;
	return page.subscribe(
		session.atom,
		(check) => {
			const now = check.waiting ? null : Option.getOrNull(AsyncResult.value(check));
			if (now?.user.id !== person) {
				return;
			}
			if (known !== undefined && known !== now.session.id) {
				afterRead(renewConnection(client, registry));
			}
			known = now.session.id;
		},
		{ immediate: true },
	);
}

function watches(services: PersonServices, registry: AtomRegistry.AtomRegistry, page: AtomRegistry.AtomRegistry, person: string) {
	const { session } = services.auth;
	const sharedCheck = Effect.suspend(() =>
		page.get(session.atom).waiting ? AtomRegistry.getResult(page, session.atom, { suspendOnWaiting: true }) : session.refresh,
	).pipe(Effect.provideService(AtomRegistry.AtomRegistry, page));
	const recheck = Effect.flatMap(sharedCheck, (answer) =>
		answer?.user.id === person ? renewConnection(services.client, registry) : Effect.interrupt,
	);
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
				({ drop }) =>
					Effect.sync(() => {
						if (!isStillThere()) {
							drop();
							forgetSteps();
						}
					}),
			);
			drafts.sweep();
			const registry = yield* Effect.acquireRelease(
				Effect.sync(() => AtomRegistry.make({ "defaultIdleTTL": 400 })),
				(open) =>
					Effect.suspend(() => {
						open.dispose();
						forgetThisPage();
						// The last answers may have reached the device after the check that ended the session had cleared it.
						return isStillThere() ? Effect.void : Effect.provide(clearStoredQueries(person), device);
					}),
			);
			registry.set(pageClock, yield* Clock.Clock);
			registry.set(lookOfReads, look);
			registry.set(runningApp, { auth: services.auth, client });
			registry.set(socketIdentity, person);
			registry.mount(client.runtime);
			yield* Effect.acquireRelease(
				Effect.sync(() => followsSession(services, registry, page, person)),
				(stop) => Effect.sync(stop),
			);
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
			return context.pipe(
				Context.add(CommandRefused, heard),
				Context.add(OnTheirWay, new Map()),
				Context.add(PersonDrafts, drafts),
				Context.add(KeyValueStore.KeyValueStore, personStore(drafts)),
			);
		}),
	);
}
