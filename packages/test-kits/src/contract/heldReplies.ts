import { Array, Deferred, Effect, Layer, Stream, SubscriptionRef } from "effect";
import { RpcClient } from "effect/rpc";
import { type ActiveClient, activityScreenSignal, clientActivity } from "@shivaedev/contract/clientActivity.ts";
import { type HeldWork, waitsOnlyForHeld } from "#contract/waitsOnlyForHeld.ts";

interface HeldReply extends HeldWork {
	readonly operation: string;
	readonly resume: Effect.Effect<void>;
}

export const heldReplies = Effect.fnUntraced(function* <E, R>(served: Layer.Layer<RpcClient.Protocol, E, R>) {
	const gates = new Map<string, Deferred.Deferred<void>>();
	const operations = new Map<string, string>();
	const replies = yield* SubscriptionRef.make<readonly HeldReply[]>([]);
	const protocol = Layer.effect(
		RpcClient.Protocol,
		Effect.map(RpcClient.Protocol, (network) =>
			RpcClient.Protocol.of({
				...network,
				run: (client, receive) =>
					network.run(client, (response) => {
						if (response._tag !== "Chunk" && response._tag !== "Exit") {
							return receive(response);
						}
						const operation = operations.get(`${client}:${response.requestId}`);
						const arrived = operation === undefined ? undefined : gates.get(operation);
						if (operation === undefined || arrived === undefined) {
							return receive(response);
						}
						const reply = { operation, resume: receive(response), streamed: response._tag === "Chunk" };
						return Effect.andThen(SubscriptionRef.update(replies, Array.append(reply)), Deferred.succeed(arrived, undefined));
					}),
				send: (client, message, transferables) => {
					if (message._tag === "Request") {
						operations.set(`${client}:${message.id}`, message.tag);
					}
					return network.send(client, message, transferables);
				},
			}),
		),
	).pipe(Layer.provide(served));
	return {
		activity: (client: ActiveClient) => {
			const activity = clientActivity(client);
			const signal = activityScreenSignal(activity);
			const current = Effect.gen(function* () {
				const shown = yield* signal.current;
				return shown.pending && waitsOnlyForHeld(yield* activity.current, yield* SubscriptionRef.get(replies)) ? { ...shown, pending: false } : shown;
			});
			return Object.assign(
				Stream.mapEffect(Stream.merge(signal, SubscriptionRef.changes(replies)), () => current),
				{ current },
			);
		},
		holds: (operation: string) =>
			Effect.sync(() => {
				const arrived = Deferred.makeUnsafe<void>();
				gates.set(operation, arrived);
				const delivers = Effect.gen(function* () {
					gates.delete(operation);
					const waiting = yield* SubscriptionRef.get(replies);
					yield* SubscriptionRef.set(
						replies,
						waiting.filter((reply) => reply.operation !== operation),
					);
					yield* Effect.forEach(
						waiting.filter((reply) => reply.operation === operation),
						(reply) => reply.resume,
						{ discard: true },
					);
				});
				return { arrives: Deferred.await(arrived), delivers };
			}),
		protocol,
	};
});
