import * as NodeWs from "@effect/platform-node/NodeWS";
import { Effect, Queue } from "effect";
import { TestClock } from "effect/testing";
import { openCompressors } from "#test/app-host/openCompressors.ts";
import type { HostState } from "#test/app-host/state.ts";

const PARTS = 3;

function echoOf(text: string) {
	return `${JSON.stringify({ _tag: "Request", headers: [], id: "1", payload: { text }, tag: "echo" })}\n`;
}

export function socketVerbs(host: HostState, tell: (line: string) => void) {
	let opened: { readonly compressors: () => number; readonly heard: Queue.Queue<string>; readonly socket: NodeWs.WebSocket } | undefined;
	function connected() {
		return opened ?? Effect.runSync(Effect.die(new Error("Open the socket first")));
	}
	// The host answers a ping only after it has read everything before it.
	const hostHasRead = Effect.callback<void>((resume) => {
		const { socket } = connected();
		socket.once("pong", () => resume(Effect.void));
		socket.ping();
	});
	return {
		compressorsBesideTheClients: () => Effect.map(hostHasRead, () => connected().compressors() - 1),
		opensSocket: () =>
			Effect.gen(function* () {
				tell("a client opens a WebSocket");
				const compressors = yield* openCompressors;
				const heard = yield* Queue.unbounded<string>();
				const socket = yield* Effect.acquireRelease(
					Effect.sync(() => new NodeWs.WebSocket(`${host.url.replace(/^http/u, "ws")}/rpc`)),
					(raw) => Effect.sync(() => raw.terminate()),
				);
				socket.on("message", (data) => Queue.offerUnsafe(heard, String(data).includes("Pong") ? "still here" : String(data)));
				socket.on("close", (code) => Queue.offerUnsafe(heard, `closed with ${code}`));
				yield* Effect.callback<void>((resume) => void socket.once("open", () => resume(Effect.void)));
				opened = { compressors, heard, socket };
				return socket.extensions;
			}),
		quietSecondsPass: (seconds: number) => {
			tell(`${seconds} quiet seconds pass`);
			return Effect.andThen(hostHasRead, TestClock.adjust(`${seconds} seconds`));
		},
		socketAnswer: () => Effect.suspend(() => Queue.take(connected().heard)),
		socketHeard: () =>
			Effect.andThen(
				hostHasRead,
				Effect.suspend(() => Queue.clear(connected().heard)),
			),
		socketSends: (text: string) => {
			tell(`the client sends ${text.length} characters to echo over the socket`);
			return Effect.sync(() => connected().socket.send(echoOf(text)));
		},
		// Compressed, the repeated words of a story would be a few bytes.
		socketSendsSlowly: (text: string) => {
			tell(`the client sends ${text.length} characters to echo in ${PARTS} parts, two seconds apart`);
			const message = echoOf(text);
			const size = Math.ceil(message.length / PARTS);
			return Effect.forEach(
				Array.from({ length: PARTS }, (_, index) => index),
				(index) =>
					Effect.gen(function* () {
						const last = index === PARTS - 1;
						connected().socket.send(message.slice(index * size, (index + 1) * size), { compress: false, fin: last });
						if (!last) {
							yield* hostHasRead;
							yield* TestClock.adjust("2 seconds");
						}
					}),
				{ discard: true },
			);
		},
	};
}
