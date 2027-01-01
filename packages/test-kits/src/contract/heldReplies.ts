import { Effect, Layer } from "effect";
import { RpcClient } from "effect/rpc";
import { replyGates } from "#contract/replyGates.ts";

export const heldReplies = Effect.fnUntraced(function* <E, R>(served: Layer.Layer<RpcClient.Protocol, E, R>) {
	const { activity, asked, holds, keeps } = yield* replyGates;
	const protocol = Layer.effect(
		RpcClient.Protocol,
		Effect.map(RpcClient.Protocol, (network) =>
			RpcClient.Protocol.of({
				...network,
				run: (client, receive) =>
					network.run(client, (response) => {
						const resume = receive(response);
						if (response._tag !== "Chunk" && response._tag !== "Exit") {
							return resume;
						}
						const kept = keeps(`${client}:${response.requestId}`, { resume, streamed: response._tag === "Chunk" });
						return Effect.flatMap(kept, (isKept) => (isKept ? Effect.void : resume));
					}),
				send: (client, message, transferables) => {
					if (message._tag === "Request") {
						asked(`${client}:${message.id}`, message.tag);
					}
					return network.send(client, message, transferables);
				},
			}),
		),
	).pipe(Layer.provide(served));
	return { activity, holds, protocol };
});
