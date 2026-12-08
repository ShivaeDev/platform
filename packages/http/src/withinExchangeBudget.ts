import { Duration, Effect } from "effect";

// An outside API that answers in seconds has hung when an exchange is still open after thirty, and would hold its caller forever.
export const DEFAULT_EXCHANGE_BUDGET = Duration.seconds(30);

// One combinator bounds every outside exchange, headers and body together, so integrations that keep their own request
// stack fail on the same terms as the API client.
export function withinExchangeBudget<TTimeout>(duration: Duration.Input, onTimeout: () => TTimeout) {
	return <A, E, R>(exchange: Effect.Effect<A, E, R>): Effect.Effect<A, E | TTimeout, R> =>
		Effect.timeoutOrElse(exchange, { duration, orElse: () => Effect.fail(onTimeout()) });
}
