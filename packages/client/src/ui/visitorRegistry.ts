import { Context, Effect, Layer } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { CommandRefused } from "@shivaedev/contract/CommandRefused.ts";
import { socketIdentity } from "@shivaedev/contract/socketIdentity.ts";
import { deviceStorage } from "#deviceStorage.ts";
import { sessionHome } from "#sessionHome.ts";
import { type LookOfReads, lookOfReads } from "#ui/look.ts";
import type { PersonServices } from "#ui/personLayer.ts";
import { runningApp } from "#ui/runningApp.ts";
import { followsSession } from "#ui/sessionFollower.ts";
import { PageRegistry } from "#ui/visitor.ts";
import { sessionNow, watchesSession } from "#ui/watchesSession.ts";

// Nobody reads here what the one before them read, and their connection is not the one that the server knows by the session of somebody else.
export function ownRegistry({ auth, client }: PersonServices, look: LookOfReads, left: number) {
	return Layer.effect(
		AtomRegistry.AtomRegistry,
		Effect.gen(function* () {
			const page = yield* PageRegistry;
			const registry = yield* Effect.acquireRelease(
				Effect.sync(() => AtomRegistry.make({ "defaultIdleTTL": 400 })),
				(open) => Effect.sync(() => open.dispose()),
			);
			registry.set(sessionHome, page);
			registry.set(deviceStorage, page.get(deviceStorage));
			registry.set(lookOfReads, look);
			registry.set(runningApp, { auth, client });
			registry.set(socketIdentity, `visitor ${left}`);
			return registry;
		}),
	);
}

// Somebody may sign in while they are on a page that stays, and then the server has to know its connection by their session.
export function following({ auth, client }: PersonServices) {
	return Layer.effectContext(
		Effect.gen(function* () {
			const page = yield* PageRegistry;
			const registry = yield* AtomRegistry.AtomRegistry;
			const followed = { auth, client, page, registry };
			yield* Effect.acquireRelease(
				Effect.sync(() => followsSession(followed)),
				(stop) => Effect.sync(stop),
			);
			const refused = watchesSession(followed, () => sessionNow(followed)?.user.id);
			return Context.make(CommandRefused, refused);
		}),
	);
}
