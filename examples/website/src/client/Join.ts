import { Effect } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Command } from "effect/ui";
import type { AuthSession } from "@shivaedev/client/authSession.ts";
import type { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";

export class Join extends Command.Service<Join>()("Join") {
	static readonly for = (session: AuthSession<RememberedSession | null, unknown>, becomeGuest: Effect.Effect<unknown, unknown>) =>
		this.toLayer(
			Effect.map(
				AtomRegistry.AtomRegistry,
				(registry) => () =>
					becomeGuest.pipe(Effect.andThen(session.refresh), Effect.ignore, Effect.provideService(AtomRegistry.AtomRegistry, registry)),
			),
		);
}
