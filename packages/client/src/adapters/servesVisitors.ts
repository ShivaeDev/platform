import { Context, Effect } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { CommandRefused } from "@shivaedev/contract/CommandRefused.ts";
import { clientServices } from "#ui/clientServices.ts";
import type { AppClient } from "#ui/connect.ts";
import type { Serve } from "#ui/makeSend.ts";
import { PageRegistry } from "#ui/visitor.ts";

// Most visitors only look, so the app connects to its host when one of them sends something, and for as long as that takes.
export const servesVisitors = Effect.fnUntraced(function* (client: AppClient) {
	const registry = yield* AtomRegistry.AtomRegistry;
	const page = yield* PageRegistry;
	const refused = yield* CommandRefused;
	const connected = Effect.andThen(AtomRegistry.mount(registry, client.runtime), clientServices(client)).pipe(
		Effect.map(Context.add(CommandRefused, refused)),
		Effect.provideService(AtomRegistry.AtomRegistry, registry),
		Effect.provideService(PageRegistry, page),
	);
	const serve: Serve = (effect) => Effect.scoped(Effect.flatMap(connected, (services) => Effect.provideContext(effect, services)));
	return serve;
});
