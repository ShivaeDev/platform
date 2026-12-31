import { Context, Effect } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as Reactivity from "effect/reactivity/Reactivity";
import type { AppClient } from "#ui/connect.ts";
import type { SendServices } from "#ui/Sending.ts";
import { PageRegistry } from "#ui/visitor.ts";

// What a command of a contract runs with. The registry is the one whose pages it changes.
export const clientServices = Effect.fnUntraced(function* ({ runtime }: Pick<AppClient, "runtime">) {
	const registry = yield* AtomRegistry.AtomRegistry;
	const context = yield* AtomRegistry.getResult(registry, runtime);
	const services: Context.Context<SendServices> = context.pipe(
		Context.add(Reactivity.Reactivity, yield* AtomRegistry.getResult(registry, runtime.atom(Reactivity.Reactivity))),
		Context.add(AtomRegistry.AtomRegistry, registry),
		Context.add(PageRegistry, yield* PageRegistry),
	);
	return services;
});
