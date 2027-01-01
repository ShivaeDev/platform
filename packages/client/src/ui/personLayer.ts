import { Clock, Context, Effect, Layer } from "effect";
import { KeyValueStore } from "effect/persistence";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type * as Reactivity from "effect/reactivity/Reactivity";
import { queryPersistence } from "@shivaedev/contract/adapters/queryPersistence.ts";
import { clearStoredQueries, openStoredQueries } from "@shivaedev/contract/adapters/storedQueryAccess.ts";
import { CommandRefused } from "@shivaedev/contract/CommandRefused.ts";
import type { ContractsClient } from "@shivaedev/contract/makeClient.ts";
import { OnTheirWay } from "@shivaedev/contract/OnTheirWay.ts";
import { socketIdentity } from "@shivaedev/contract/socketIdentity.ts";
import { storedQueries } from "@shivaedev/contract/storedQueries.ts";
import type { Auth } from "#Auth.ts";
import { draftSession } from "#adapters/draftSession.ts";
import { forgetThisPage } from "#adapters/inThisPage.ts";
import { deviceStorage } from "#deviceStorage.ts";
import { pageHidden } from "#pageHidden.ts";
import { sessionHome } from "#sessionHome.ts";
import type { AppPart } from "#ui/AppPart.ts";
import { clientServices } from "#ui/clientServices.ts";
import type { AppClient } from "#ui/connect.ts";
import { keepsLastLook } from "#ui/keepsLastLook.ts";
import { type LookOfReads, lookOfReads } from "#ui/look.ts";
import { PersonDrafts, pageDrafts } from "#ui/PersonDrafts.ts";
import { personStore } from "#ui/personStore.ts";
import { pageClock } from "#ui/rested.ts";
import { runningApp } from "#ui/runningApp.ts";
import { followsSession } from "#ui/sessionFollower.ts";
import { PageRegistry } from "#ui/visitor.ts";
import { sessionNow, watchesSession } from "#ui/watchesSession.ts";

export interface PersonServices {
	readonly auth: Auth;
	readonly client: AppClient;
	readonly onConnect?: ((registry: AtomRegistry.AtomRegistry) => void) | undefined;
	readonly parts: readonly AppPart[];
}

export function personLayer(
	services: PersonServices,
	person: string,
	look: LookOfReads,
): Layer.Layer<AtomRegistry.AtomRegistry | ContractsClient | Reactivity.Reactivity, never, PageRegistry> {
	const { auth, client, onConnect, parts } = services;
	return Layer.effectContext(
		Effect.gen(function* () {
			const page = yield* PageRegistry;
			const device = page.get(deviceStorage);
			function isStillThere() {
				return sessionNow({ auth, page })?.user.id === person;
			}
			const drafts = yield* Effect.acquireRelease(
				Effect.sync(() => draftSession(person, page.get(pageDrafts))),
				({ drop }) =>
					Effect.sync(() => {
						if (!isStillThere()) {
							drop();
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
			registry.set(sessionHome, page);
			registry.set(pageClock, yield* Clock.Clock);
			registry.set(lookOfReads, look);
			registry.set(runningApp, { auth, client });
			registry.set(socketIdentity, person);
			registry.mount(client.runtime);
			const followed = { auth, client, page, registry };
			yield* Effect.acquireRelease(
				Effect.sync(() => followsSession(followed, person)),
				(stop) => Effect.sync(stop),
			);
			const heard = watchesSession(followed, () => person);
			onConnect?.(registry);
			registry.set(storedQueries, yield* Effect.provide(openStoredQueries(person), device));
			registry.mount(queryPersistence);
			registry.subscribe(pageHidden, (hidden) => hidden && registry.get(queryPersistence)?.flush());
			yield* Effect.provideService(keepsLastLook(person, isStillThere), AtomRegistry.AtomRegistry, registry);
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
