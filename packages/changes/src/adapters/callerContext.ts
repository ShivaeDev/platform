import { Context, Effect } from "effect";

// within's native combinator types its body without the channel's services, so the hook and sink run on the caller's context beneath whatever the native body provides.
export function callerContext<R>(): Effect.Effect<<A, E>(effect: Effect.Effect<A, E, R>) => Effect.Effect<A, E>, never, R> {
	return Effect.map(
		Effect.context<R>(),
		(captured) =>
			<A, E>(effect: Effect.Effect<A, E, R>) =>
				Effect.flatMap(Effect.context<never>(), (current) => Effect.provideContext(effect, Context.merge(captured, current))),
	);
}
