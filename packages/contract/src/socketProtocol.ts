import { Clock, Effect, Equal, Layer, Schedule } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { RpcClient, RpcSerialization } from "effect/rpc";
import * as Socket from "effect/socket/Socket";
import { resumeSocket } from "#adapters/resumeSocket.ts";
import type { ClientOptions } from "#ClientOptions.ts";
import { connectionProtocol } from "#connectionProtocol.ts";
import type { ResumeSource } from "#resume.ts";
import { SocketClock } from "#SocketClock.ts";
import { authenticateSocket } from "#socketAuthentication.ts";

interface SocketOptions {
	readonly bearerToken: ClientOptions["bearerToken"];
	readonly headers: ClientOptions["headers"];
	readonly identity: string | undefined;
	readonly resume: ResumeSource;
	readonly url: string;
	readonly webSocketConstructor: ClientOptions["webSocketConstructor"];
}

const socketMemoMaps = new WeakMap<Clock.Clock, Layer.MemoMap>();

// Clients built with the same resume source share one socket, so the family keys a source by its identity.
const sources = new WeakMap<ResumeSource, { readonly source: ResumeSource }>();

export function socketProtocol(options: SocketOptions) {
	let reference = sources.get(options.resume);
	if (reference === undefined) {
		reference = Equal.byReference({ source: options.resume });
		sources.set(options.resume, reference);
	}
	return protocols({ ...options, resume: reference });
}

const protocols = Atom.family((options: Omit<SocketOptions, "resume"> & { readonly resume: { readonly source: ResumeSource } }) => {
	const opened =
		options.bearerToken === undefined
			? Socket.layerWebSocket(options.url, { headers: options.headers })
			: Layer.effect(Socket.Socket, authenticateSocket(options.url, options.bearerToken, options.headers));
	const authenticated = opened.pipe(Layer.provide(options.webSocketConstructor ?? Socket.layerWebSocketConstructorGlobal));
	const socket = Layer.effect(Socket.Socket, resumeSocket(options.resume.source)).pipe(
		Layer.provide(authenticated),
		Layer.provide(RpcSerialization.layerNdjson),
	);
	const managed = connectionProtocol(
		RpcClient.layerProtocolSocket({
			retryPolicy: Schedule.jittered(Schedule.min([Schedule.exponential(500, 1.5), Schedule.spaced(5000)])),
		}).pipe(Layer.provide(socket), Layer.provide(RpcSerialization.layerNdjson)),
	);
	return Layer.effectContext(
		Effect.gen(function* () {
			const clock = yield* SocketClock;
			let memo = socketMemoMaps.get(clock);
			if (memo === undefined) {
				memo = yield* Layer.makeMemoMap;
				socketMemoMaps.set(clock, memo);
			}
			const protocol = managed.pipe(Layer.provide(Layer.succeed(Clock.Clock, clock)));
			return yield* Layer.buildWithMemoMap(protocol, memo, yield* Effect.scope);
		}),
	);
});
