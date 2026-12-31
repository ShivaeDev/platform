import { Effect } from "effect";

// A Command's body may ask for nothing, so what it runs for somebody else gets the services from where the Command's Layer was built.
export function withServices<R>() {
	return Effect.map(
		Effect.context<R>(),
		(services) =>
			<A, E>(effect: Effect.Effect<A, E, R>) =>
				Effect.provideContext(effect, services),
	);
}
