import { Effect } from "effect";
import type * as Socket from "effect/socket/Socket";

// A client gives its connection up after five to ten silent seconds, and after two and a half when its app comes back to the front.
const EVERY = "2 seconds";
const MORE_THAN_PINGS = 1024;

// A client's own pings wait behind the large message it sends, so without a word from here it takes a slow upload for a lost connection.
export const arrivingMessage = Effect.fnUntraced(function* (received: () => number, sayStillHere: Effect.Effect<void, Socket.SocketError>) {
	let before = received();
	yield* Effect.suspend(() => {
		const now = received();
		const arrives = now - before > MORE_THAN_PINGS;
		before = now;
		return arrives ? sayStillHere : Effect.void;
	}).pipe(Effect.delay(EVERY), Effect.forever, Effect.ignore, Effect.forkScoped);
});
