import { Effect, Stream } from "effect";
import type { Digest } from "effect/crypto";
import type { LiveHint } from "#adapters/openLiveHints.ts";
import { openQuery } from "#live-server/openQuery.ts";
import { LiveServer } from "#live-server/service.ts";
import type { QueryRerun, QuerySubscription } from "#querySubscription.ts";
import type { QueryUpdate } from "#queryUpdate.ts";

// A client that named itself hears when a full read begins and which of its commands a round has passed.
function framed(syncing: boolean, { reason, synced }: LiveHint, answers: readonly QueryUpdate[]): readonly QueryUpdate[] {
	if (!syncing) {
		return answers;
	}
	return [
		...(reason === "resync" ? [{ _tag: "Syncing" } as const] : []),
		...answers,
		...(synced.length === 0 ? [] : [{ _tag: "Synced", ids: synced } as const]),
	];
}

const open = Effect.fnUntraced(function* <R>(subscription: QuerySubscription<unknown, R>, read: QueryRerun<unknown, R>) {
	const { keys, syncClient } = subscription;
	const server = yield* LiveServer;
	if (syncClient !== undefined) {
		yield* server.enter(syncClient);
	}
	const hints = yield* server.register(keys, syncClient);
	const answers = Effect.map(openQuery(subscription, read, hints), (answer) => [answer]);
	return hints.stream.pipe(
		// A command's number changed nothing that the query reads, so it is confirmed without asking the session or the policy.
		Stream.mapEffect((hint) =>
			Effect.map(hint.reason === "confirmed" ? Effect.succeed([]) : answers, (current) => framed(syncClient !== undefined, hint, current)),
		),
		Stream.flatMap(Stream.fromIterable),
	);
});

export function subscribe<E, R>(
	subscription: QuerySubscription<E, R>,
	read: QueryRerun<E, R>,
): Stream.Stream<QueryUpdate, E, R | Digest.Digest | typeof LiveServer.Identifier>;
export function subscribe<R>(subscription: QuerySubscription<unknown, R>, read: QueryRerun<unknown, R>) {
	return Stream.unwrap(open(subscription, read));
}
