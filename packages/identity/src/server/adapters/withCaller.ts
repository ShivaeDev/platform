import { type Context, Effect } from "effect";

// Who calls is known once the session is read, so it comes as a context for this one call and not from a Layer.
export function withCaller<S, E2, R2>(caller: Effect.Effect<Context.Context<S>, E2, R2>) {
	return <A, E, R>(effect: Effect.Effect<A, E, R>) => Effect.flatMap(caller, (services) => Effect.provideContext(effect, services));
}
