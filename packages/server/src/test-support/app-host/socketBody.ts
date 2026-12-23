import * as NodeWs from "@effect/platform-node/NodeWS";
import { Effect } from "effect";
import * as Socket from "effect/socket/Socket";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { hostOptions } from "#test/app-host/story.ts";

export const socketBody = storyKit({
	...hostOptions(),
	name: "RPC messages",
	verbs: (state, story) => {
		let connection: { raw: NodeWs.WebSocket; reader: Socket.Reader } | undefined;
		let closed = false;
		function warnings() {
			return state.logs.logs
				.filter(({ level }) => level === "Warn")
				.map(({ annotations, message }) => ({ annotations, message: [message].flat().join(" ") }));
		}
		function connected() {
			if (connection === undefined) {
				throw new Error("Open the RPC socket first");
			}
			return connection;
		}
		return {
			...hostOptions().verbs(state, story),
			openSocket: () =>
				Effect.gen(function* () {
					story.tell("a client opens a real WebSocket");
					const raw = yield* Effect.acquireRelease(
						Effect.sync(() => new NodeWs.WebSocket(`${state.url.replace(/^http/u, "ws")}/rpc`)),
						(websocket) => Effect.sync(() => websocket.terminate()),
					);
					const socket = yield* Socket.fromWebSocket(Effect.succeed(raw));
					connection = { raw, reader: yield* socket.reader };
				}),
			// The host logs as its reader fails, which can come after the client sees the close.
			recordedWarnings: () =>
				(closed ? state.logs.untilLogged(({ level }) => level === "Warn", { name: "the host warns" }) : Effect.void).pipe(
					Effect.andThen(Effect.sync(warnings)),
				),
			sendSocketMessage: (body: string) =>
				Effect.sync(() => {
					story.tell(`the client sends an RPC message of ${Buffer.byteLength(body)} bytes`);
					connected().raw.send(body);
				}),
			socketAnswer: () =>
				connected().reader.pull.pipe(
					Effect.match({
						onFailure: (error) => {
							closed = true;
							return closure(error);
						},
						onSuccess: (frames) => ({
							body: frames.map((frame) => (typeof frame === "string" ? frame : new TextDecoder().decode(frame))).join(""),
							connection: "open",
						}),
					}),
				),
			socketExtensions: () => Effect.sync(() => connected().raw.extensions),
		};
	},
});

function closure(error: Socket.SocketError) {
	return {
		code: error.reason._tag === "SocketCloseError" ? error.reason.code : undefined,
		connection: "closed",
		error: error._tag,
		reason: error.reason._tag,
	};
}
