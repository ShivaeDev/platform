import * as NodeWs from "@effect/platform-node/NodeWS";
import { Effect } from "effect";
import * as Socket from "effect/socket/Socket";
import { TestClock } from "effect/testing";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { hostOptions } from "#test/app-host/story.ts";

export const socketBody = storyKit({
	...hostOptions(),
	name: "RPC messages",
	verbs: (state, story) => {
		let connection: { raw: NodeWs.WebSocket; reader: Socket.Reader } | undefined;
		let closed = false;
		const heard: string[] = [];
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
		const hostReadSoFar = Effect.callback<void>((resume) => {
			connected().raw.once("pong", () => resume(Effect.void));
			connected().raw.ping();
		});
		return {
			...hostOptions().verbs(state, story),
			heard: () => Effect.map(hostReadSoFar, () => [...heard]),
			openSocket: () =>
				Effect.gen(function* () {
					story.tell("a client opens a real WebSocket");
					const raw = yield* Effect.acquireRelease(
						Effect.sync(() => new NodeWs.WebSocket(`${state.url.replace(/^http/u, "ws")}/rpc`)),
						(websocket) => Effect.sync(() => websocket.terminate()),
					);
					raw.on("message", (data) => heard.push(String(data).includes("Pong") ? "still here" : "an answer"));
					const socket = yield* Socket.fromWebSocket(Effect.succeed(raw));
					connection = { raw, reader: yield* socket.reader };
				}),
			// The host logs as its reader fails, which can come after the client sees the close.
			recordedWarnings: () =>
				(closed ? state.logs.untilLogged(({ level }) => level === "Warn", { name: "the host warns" }) : Effect.void).pipe(
					Effect.andThen(Effect.sync(warnings)),
				),
			secondsPass: (seconds: number) =>
				Effect.gen(function* () {
					story.tell(`${seconds} quiet seconds pass`);
					yield* hostReadSoFar;
					yield* TestClock.adjust(`${seconds} seconds`);
				}),
			sendSocketMessage: (body: string) =>
				Effect.sync(() => {
					story.tell(`the client sends an RPC message of ${Buffer.byteLength(body)} bytes`);
					connected().raw.send(body);
				}),
			// Compressed, the repeated words of a story would be a few bytes.
			sendSocketPart: (part: string, { last }: { readonly last: boolean }) =>
				Effect.gen(function* () {
					story.tell(`${last ? "the last" : "another"} ${part.length} bytes of a message arrive within two seconds`);
					connected().raw.send(part, { compress: false, fin: last });
					yield* hostReadSoFar;
					yield* TestClock.adjust("2 seconds");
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
