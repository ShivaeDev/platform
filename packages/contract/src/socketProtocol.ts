import { Clock, Effect, Layer, Schedule } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { RpcClient, RpcSerialization } from "effect/rpc";
import * as Socket from "effect/socket/Socket";
import { backoff } from "@shivaedev/errors/backoff.ts";
import { pageSocketConstructor } from "#adapters/earlySocket.ts";
import { resumeSocket } from "#adapters/resumeSocket.ts";
import type { ClientOptions } from "#ClientOptions.ts";
import { connectionProtocol } from "#connectionProtocol.ts";
import { ConnectionReadiness } from "#connectionReadiness.ts";
import { ResumeSource, type ResumeSource as Source } from "#resume.ts";
import { SocketClock } from "#SocketClock.ts";
import { authenticateSocket } from "#socketAuthentication.ts";

interface SocketOptions {
	readonly bearerToken: ClientOptions["bearerToken"];
	readonly headers: ClientOptions["headers"];
	readonly identity: string | undefined;
	readonly url: string;
	readonly webSocketConstructor: ClientOptions["webSocketConstructor"];
}

// Runtimes with the same clock and resume source share one socket; a different source needs its own probe listener.
const socketMemoMaps = new WeakMap<Clock.Clock, WeakMap<Source, Layer.MemoMap>>();

// The socket keeps one schedule for its whole life, so without a new start each lost connection would wait longer than the last.
function reconnects(answered: () => boolean) {
	const start = Schedule.toStep(backoff("500 millis", "5 seconds"));
	return Schedule.fromStep(
		Effect.map(start, (first) => {
			let step = first;
			return Effect.fnUntraced(function* (now: number, error: Socket.SocketError) {
				if (answered()) {
					step = yield* start;
				}
				return yield* step(now, error);
			});
		}),
	);
}

export const socketProtocol = Atom.family((options: SocketOptions) => {
	const opened =
		options.bearerToken === undefined
			? Socket.layerWebSocket(options.url, { headers: options.headers })
			: Layer.effect(Socket.Socket, authenticateSocket(options.url, options.bearerToken, options.headers));
	const authenticated = opened.pipe(Layer.provide(options.webSocketConstructor ?? pageSocketConstructor));
	const socket = Layer.effect(Socket.Socket, resumeSocket).pipe(Layer.provide(authenticated), Layer.provide(RpcSerialization.layerNdjson));
	const managed = connectionProtocol(
		Layer.unwrap(
			Effect.map(ConnectionReadiness, ({ takeAnswered }) => RpcClient.layerProtocolSocket({ retryPolicy: reconnects(takeAnswered) })),
		).pipe(Layer.provide(socket), Layer.provide(RpcSerialization.layerNdjson)),
	);
	return Layer.effectContext(
		Effect.gen(function* () {
			const clock = yield* SocketClock;
			const source = yield* ResumeSource;
			let bySource = socketMemoMaps.get(clock);
			if (bySource === undefined) {
				bySource = new WeakMap();
				socketMemoMaps.set(clock, bySource);
			}
			let memo = bySource.get(source);
			if (memo === undefined) {
				memo = yield* Layer.makeMemoMap;
				bySource.set(source, memo);
			}
			const protocol = managed.pipe(Layer.provide(Layer.succeed(Clock.Clock, clock)));
			return yield* Layer.buildWithMemoMap(protocol, memo, yield* Effect.scope);
		}),
	);
});
