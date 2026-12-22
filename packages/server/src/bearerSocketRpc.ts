import { Effect, Option, Schema, type Scope } from "effect";
import { Headers, HttpServerRequest, HttpServerResponse } from "effect/http";
import * as Socket from "effect/socket/Socket";
import { SocketAuthentication } from "@shivaedev/contract/socketAuthentication.ts";
import { Unauthorized } from "@shivaedev/errors/taxonomy.ts";

export const bearerSocketRpc = Effect.fnUntraced(function* (
	handler: Effect.Effect<HttpServerResponse.HttpServerResponse, never, HttpServerRequest.HttpServerRequest | Scope.Scope>,
) {
	const request = yield* HttpServerRequest.HttpServerRequest;
	const socket = yield* Effect.orDie(request.upgrade);
	const reader = yield* Effect.orDie(socket.reader);
	const writer = yield* socket.writer;
	function unauthorized() {
		return writer.write(new Socket.CloseEvent(1008, "Authentication required")).pipe(Effect.as(HttpServerResponse.empty()));
	}
	return yield* Effect.gen(function* () {
		const frames = yield* reader.pull.pipe(Effect.timeout("5 seconds"));
		const frame = frames[0];
		const auth =
			typeof frame === "string" && frame.length <= 8192
				? Schema.decodeUnknownOption(Schema.fromJsonString(SocketAuthentication))(frame)
				: Option.none();
		if (Option.isNone(auth)) {
			return yield* new Unauthorized({ message: "Authentication required" });
		}
		const authenticated = request.modify({ headers: Headers.set(request.headers, "authorization", `Bearer ${auth.value.token}`) });
		let buffered = frames.slice(1);
		const authenticatedSocket: Socket.Socket = {
			...socket,
			reader: Effect.succeed({
				...reader,
				pull: Effect.suspend(() => {
					if (buffered.length === 0) {
						return reader.pull;
					}
					const [first, ...rest] = buffered;
					buffered = [];
					return first === undefined ? reader.pull : Effect.succeed([first, ...rest] as const);
				}),
			}),
		};
		const transport = new Proxy(authenticated, {
			get: (target, key, receiver) => (key === "upgrade" ? Effect.succeed(authenticatedSocket) : Reflect.get(target, key, receiver)),
		});
		return yield* Effect.provideService(handler, HttpServerRequest.HttpServerRequest, transport);
	}).pipe(
		Effect.catchTags({ TimeoutError: unauthorized, Unauthorized: unauthorized }),
		Effect.catchTag("SocketError", () => Effect.succeed(HttpServerResponse.empty())),
	);
});
