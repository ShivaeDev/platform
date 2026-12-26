import { Clock, Effect, Stream } from "effect";
import type * as Socket from "effect/socket/Socket";

// A client gives its connection up after five to ten silent seconds, and after two and a half when its app comes back to the front.
const EVERY = 2000;
const MORE_THAN_PINGS = 1024;

// A client's own pings wait behind the large message it sends, so without a word from here it takes a slow upload for a lost connection.
export const arrivingMessage = Effect.fnUntraced(function* (arrivals: Stream.Stream<number>, sayStillHere: Effect.Effect<void, Socket.SocketError>) {
	let said = yield* Clock.currentTimeMillis;
	let received = 0;
	yield* arrivals.pipe(
		Stream.runForEach((size) =>
			Effect.flatMap(Clock.currentTimeMillis, (now) => {
				received += size;
				if (received <= MORE_THAN_PINGS || now - said < EVERY) {
					return Effect.void;
				}
				said = now;
				received = 0;
				return sayStillHere;
			}),
		),
		Effect.ignore,
		Effect.forkScoped,
	);
});
