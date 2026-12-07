import { type Duration, Effect } from "effect";

// One combinator bounds every outside exchange, headers and body together, so integrations that keep their own request
// stack fail on the same terms as the API client.
export function withinExchangeBudget<TTimeout>(duration: Duration.Input, onTimeout: () => TTimeout) {
	return <A, E, R>(exchange: Effect.Effect<A, E, R>): Effect.Effect<A, E | TTimeout, R> =>
		Effect.timeoutOrElse(exchange, { duration, orElse: () => Effect.fail(onTimeout()) });
}
