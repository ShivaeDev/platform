import { type Context, Effect } from "effect";

export function withRefreshedSession<A, E, R>(refresh: Effect.Effect<Context.Context<never>, E, R> | undefined, update: Effect.Effect<A, E, R>) {
	return refresh === undefined ? update : Effect.flatMap(refresh, (current) => Effect.provideContext(update, current));
}
