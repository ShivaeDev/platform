import { Effect, FiberSet, Queue, Redacted, Ref, Schema } from "effect";
import { Socket } from "effect/socket";
import { DiscordConfig } from "#DiscordConfig.ts";
import { DiscordToken } from "#DiscordToken.ts";
import {
	decodeData,
	decodeFrame,
	FRESH_CLOSE,
	type GatewayDispatch,
	type GatewayFrame,
	type GatewaySession,
	Hello,
	RESUMABLE_CLOSE,
	Ready,
	reconnect,
} from "#gatewayProtocol.ts";

export const gatewayConnection = Effect.fn("Discord.gatewayConnection")(function* (session: GatewaySession, events: Queue.Enqueue<GatewayDispatch>) {
	const socket = yield* Socket.Socket;
	const token = yield* DiscordToken;
	const { intents } = yield* DiscordConfig;
	const reader = yield* socket.reader;
	const writer = yield* socket.writer;
	const heartbeats = yield* FiberSet.make<never, Socket.SocketError>();
	const acknowledged = yield* Ref.make(true);
	const send = Effect.fnUntraced(function* (op: number, d: unknown) {
		const frame = yield* Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown))({ d, op }).pipe(Effect.orDie);
		yield* writer.write(frame);
	});
	function leave(code: number) {
		return writer.write(new Socket.CloseEvent(code)).pipe(Effect.andThen(reconnect(code)));
	}
	// A beat whose predecessor Discord never acknowledged means the connection is a zombie, so it reconnects instead.
	const beat = Effect.gen(function* () {
		if (!(yield* Ref.getAndSet(acknowledged, false))) {
			return yield* leave(RESUMABLE_CLOSE);
		}
		yield* send(1, session.sequence);
	});
	const hello = Effect.fnUntraced(function* (data: unknown) {
		const { heartbeatInterval } = yield* decodeData(Hello, data);
		const payload =
			session.sessionId === undefined
				? { intents, properties: { browser: "platform", device: "platform", os: "linux" }, token: Redacted.value(token) }
				: { seq: session.sequence, "session_id": session.sessionId, token: Redacted.value(token) };
		yield* send(session.sessionId === undefined ? 2 : 6, payload);
		yield* FiberSet.run(heartbeats, beat.pipe(Effect.delay(heartbeatInterval), Effect.forever));
	});
	const deliver = Effect.fnUntraced(function* (frame: GatewayFrame) {
		if (frame.t === "READY") {
			const ready = yield* decodeData(Ready, frame.d);
			session.sessionId = ready.sessionId;
			session.resumeUrl = ready.resumeUrl;
		}
		if (frame.t === "READY" || frame.t === "RESUMED") {
			session.established = true;
		}
		if (frame.t !== undefined && frame.t !== null && frame.s !== undefined && frame.s !== null) {
			yield* Queue.offer(events, { data: frame.d, sequence: frame.s, type: frame.t });
		}
	});
	const handle = Effect.fnUntraced(function* (raw: string | Uint8Array) {
		const frame = yield* decodeFrame(raw).pipe(Effect.catch(() => leave(RESUMABLE_CLOSE)));
		if (frame.s !== undefined && frame.s !== null) {
			session.sequence = frame.s;
		}
		switch (frame.op) {
			case 10:
				return yield* hello(frame.d);
			case 11:
				return yield* Ref.set(acknowledged, true);
			case 1:
				return yield* send(1, session.sequence);
			case 7:
				return yield* leave(RESUMABLE_CLOSE);
			case 9:
				if (frame.d === true) {
					return yield* leave(RESUMABLE_CLOSE);
				}
				session.sessionId = undefined;
				session.resumeUrl = undefined;
				session.sequence = null;
				return yield* leave(FRESH_CLOSE);
			case 0:
				return yield* deliver(frame);
		}
	});
	const consume = Effect.forever(Effect.flatMap(reader.pull, (frames) => Effect.forEach(frames, handle, { discard: true })));
	// FiberSet.join completes only when a heartbeat fiber fails, which ends the connection as a reader failure would.
	return yield* Effect.raceFirst(consume, FiberSet.join(heartbeats).pipe(Effect.andThen(Effect.never)));
}, Effect.scoped);
// Measured: the files of #3351.
