import { Effect } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { NeedsAuth } from "#ui/needs.ts";
import { appAuth } from "#ui/runningApp.ts";
import { connectionRenewed } from "#ui/sessionFollower.ts";
import { PageRegistry } from "#ui/visitor.ts";

const starts = Effect.gen(function* () {
	const { actions, session } = yield* appAuth;
	const page = yield* PageRegistry;
	yield* Effect.provideService(actions.startGuest.run({}), AtomRegistry.AtomRegistry, page);
	yield* AtomRegistry.getResult(page, session.atom, { suspendOnWaiting: true });
	yield* connectionRenewed;
});

// Makes a visitor a guest. What runs after it is sent as that guest, and whoever is one already stays who they are.
export function startGuest(): Effect.Effect<void, Effect.Error<typeof starts>, AtomRegistry.AtomRegistry | NeedsAuth | PageRegistry> {
	return starts;
}
