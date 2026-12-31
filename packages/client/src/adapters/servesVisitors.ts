import { Effect } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { clientServices } from "#ui/clientServices.ts";
import type { AppClient } from "#ui/connect.ts";
import type { Serve } from "#ui/Send.ts";

// Most visitors only look, so the app connects to its host when one of them sends something, and for as long as that takes.
export function servesVisitors(client: AppClient) {
	return Effect.map(AtomRegistry.AtomRegistry, (registry): Serve => {
		const connected = Effect.andThen(AtomRegistry.mount(registry, client.runtime), clientServices(client)).pipe(
			Effect.provideService(AtomRegistry.AtomRegistry, registry),
		);
		return (effect) => Effect.scoped(Effect.flatMap(connected, (services) => Effect.provideContext(effect, services)));
	});
}
