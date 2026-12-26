import * as NodeHttpServerRequest from "@effect/platform-node/NodeHttpServerRequest";
import { Effect, Predicate } from "effect";
import { HttpServerRequest } from "effect/http";
import { RpcMessage, RpcSerialization } from "effect/rpc";
import type * as Socket from "effect/socket/Socket";
import { arrivals } from "#arrivals.ts";
import { arrivingMessage } from "#arrivingMessage.ts";

// The listener's WebSocket server holds the limit and closes with 1009 before a message reaches this reader, so all that is left here is to say so.
export const boundedRpcSocket = Effect.fnUntraced(function* (limit: number, route: string) {
	const request = yield* HttpServerRequest.HttpServerRequest;
	const { socket: line } = NodeHttpServerRequest.toIncomingMessage(request);
	const serialization = yield* RpcSerialization.RpcSerialization;
	const stillHere = yield* Effect.sync(() => serialization.makeUnsafe().encode(RpcMessage.constPong) ?? "");
	const refused = Effect.logWarning(
		`An RPC message exceeded the ${limit}-byte body limit at ${route}, so the host closed the socket with code 1009. Raise maxBodySize if the application sends larger messages.`,
	).pipe(Effect.annotateLogs({ "rpc.maxBodySize": limit, "url.path": route }));
	const upgrade = Effect.map(
		request.upgrade,
		(socket): Socket.Socket => ({
			...socket,
			reader: Effect.gen(function* () {
				const writer = yield* socket.writer;
				yield* arrivingMessage(arrivals(line), writer.write(stillHere));
				const reader = yield* socket.reader;
				return { ...reader, pull: Effect.tapError(reader.pull, (error) => (payloadRefused(error) ? refused : Effect.void)) };
			}),
		}),
	);
	return new Proxy(request, {
		get: (target, key, receiver) => (key === "upgrade" ? upgrade : Reflect.get(target, key, receiver)),
	});
});

function payloadRefused(error: Socket.SocketError) {
	const cause = error.reason._tag === "SocketReadError" ? error.reason.cause : undefined;
	return (
		Predicate.hasProperty(cause, "error") && Predicate.hasProperty(cause.error, "code") && cause.error.code === "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
	);
}
