import { Effect, Stream } from "effect";
import type { LiveHint } from "#adapters/openLiveHints.ts";
import { openQuery } from "#live-server/openQuery.ts";
import { LiveServer } from "#live-server/service.ts";
import type { QueryRerun, QuerySubscription } from "#querySubscription.ts";
import type { QueryUpdate } from "#queryUpdate.ts";

// A client that named itself hears when a full read begins and which of its commands a round has passed.
function framed(syncing: boolean, { reason, synced }: LiveHint, updates: readonly QueryUpdate[]): readonly QueryUpdate[] {
	if (!syncing) {
		return updates;
	}
	return [
		...(reason === "resync" ? [{ _tag: "Syncing" } as const] : []),
		...updates,
		...(synced.length === 0 ? [] : [{ _tag: "Synced", ids: synced } as const]),
	];
}

function subscribeQuery<E, R>(
	subscription: QuerySubscription<E, R>,
	read: QueryRerun<E, R>,
): Effect.Effect<Stream.Stream<QueryUpdate, E, R>, never, typeof LiveServer.Identifier>;
function subscribeQuery<R>(subscription: QuerySubscription<unknown, R>, read: QueryRerun<unknown, R>) {
	return Effect.fnUntraced(function* () {
		const server = yield* LiveServer;
		const { keys, syncClient } = subscription;
		const hints = yield* server.register(keys, syncClient);
		return hints.pipe(
			Stream.flatMap((registration) => {
				const update = openQuery(subscription, read, registration);
				return registration.stream.pipe(
					// A command's number changed nothing that the query reads, so it is confirmed without asking the session or the policy.
					Stream.mapEffect((hint) =>
						Effect.map(hint.reason === "confirmed" ? Effect.succeed([]) : Effect.map(update, (answer) => [answer]), (updates) =>
							framed(syncClient !== undefined, hint, updates),
						),
					),
					Stream.flatMap(Stream.fromIterable),
				);
			}),
		);
	})();
}

export const subscribe = Effect.fn("LiveServer.subscribe")(subscribeQuery);
