import { Effect } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { NeedsAuth } from "#ui/needs.ts";
import { appAuth } from "#ui/runningApp.ts";
import { connectionRenewed } from "#ui/sessionFollower.ts";
import { PageRegistry } from "#ui/visitor.ts";

const starts = Effect.gen(function* () {
	const { actions, session } = yield* appAuth;
	const page = yield* PageRegistry;
	const known = page.get(session.atom);
	if (!AsyncResult.isSuccess(known) || known.waiting || known.value === null) {
		yield* Effect.provideService(actions.startGuest.run({}), AtomRegistry.AtomRegistry, page);
		yield* AtomRegistry.getResult(page, session.atom, { suspendOnWaiting: true });
	}
	yield* connectionRenewed;
});

// Makes a visitor a guest. What runs after it is sent as that guest. Whoever is somebody already stays who they are, and the server is not asked,
// because each time it is counts among the few guests that one address may start.
export function startGuest(): Effect.Effect<void, Effect.Error<typeof starts>, AtomRegistry.AtomRegistry | NeedsAuth | PageRegistry> {
	return starts;
}
