import { Context, Effect } from "effect";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";

// A command runs with the services around the component that sent it, and with those from here where nothing stands there. The types of a page
// leave out what it gets from here.
export function nearestServices<H>() {
	return Effect.map(
		Effect.context<H>(),
		(here) =>
			<A, E, R>(effect: Effect.Effect<A, E, R>): Effect.Effect<A, E> =>
				Effect.updateContext(effect, (around: Context.Context<never>) => trusted<Context.Context<R>>(Context.merge(here, around))),
	);
}
