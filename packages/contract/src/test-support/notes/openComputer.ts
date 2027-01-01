import * as NodeWs from "@effect/platform-node/NodeWS";
import { Clock, type Duration, Effect, Latch, Layer } from "effect";
import * as Socket from "effect/socket/Socket";
import { storyRuntime } from "@shivaedev/test-story/client/storyRuntime.ts";
import { forwardingProxy } from "@shivaedev/test-story/server/forwardingProxy.ts";
import { randomDraw } from "@shivaedev/test-story/server/randomDraw.ts";
import { untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { appResume, ResumeSource } from "#resume.ts";
import { SocketClock } from "#SocketClock.ts";
import { passes } from "#test/notes/passes.ts";
import type { NotesApp } from "#test/notes/story.ts";

export const waysBack = ["visibilitychange", "online", "the phone's app"] as const;
type WayBack = (typeof waysBack)[number];

function resumes() {
	const listeners: { readonly way: string; readonly wake: () => void }[] = [];
	const document: { visibilityState: string } = { visibilityState: "visible" };
	function drop(wake: () => void) {
		listeners.splice(
			listeners.findIndex((listener) => listener.wake === wake),
			1,
		);
	}
	function native(wake: () => void) {
		listeners.push({ wake, way: "the phone's app" });
		return () => drop(wake);
	}
	const window = {
		addEventListener: (way: string, wake: () => void) => {
			listeners.push({ wake, way });
		},
		document,
		removeEventListener: (_way: string, wake: () => void) => drop(wake),
	};
	return { document, listeners, source: appResume({ native, window }) };
}

// The computer or phone of one person, with a network of its own. Its app lives on the story's clock, where each new try waits exactly as long as the last one doubled.
export const openComputer = Effect.fnUntraced(function* (app: NotesApp, upstream: string, person: string) {
	const network = yield* forwardingProxy(upstream);
	const { document, listeners, source } = resumes();
	const session = { acknowledges: true, person };
	const sockets: NodeWs.WebSocket[] = [];
	const received: string[] = [];
	const deaf = new Set<NodeWs.WebSocket>();
	const unanswered = new Set<NodeWs.WebSocket>();
	const heartbeat = Latch.makeUnsafe(true);
	const online = Latch.makeUnsafe();
	const offline = Latch.makeUnsafe(true);
	const runtime = yield* storyRuntime;
	runtime.addGlobalLayer(Layer.mergeAll(Layer.succeed(SocketClock, yield* Clock.Clock), Layer.succeed(ResumeSource, source), randomDraw(0.5)));
	function answered(socket: NodeWs.WebSocket) {
		unanswered.delete(socket);
		if (unanswered.size === 0) {
			heartbeat.openUnsafe();
		}
	}
	function dial(address: string) {
		const socket = new NodeWs.WebSocket(address, { headers: { cookie: `person=${session.person}`, origin: network.url } });
		const send = socket.send.bind(socket);
		sockets.push(socket);
		socket
			.on("open", () => {
				offline.closeUnsafe();
				online.openUnsafe();
			})
			.on("message", (data) => {
				received.push(String(data));
				answered(socket);
			})
			.on("close", () => {
				online.closeUnsafe();
				offline.openUnsafe();
				answered(socket);
			});
		return Object.assign(socket, {
			send: (data: Parameters<typeof send>[0]) => {
				if (deaf.has(socket) || (!session.acknowledges && String(data).includes('"Ack"'))) {
					return;
				}
				if (String(data).includes('"Ping"')) {
					unanswered.add(socket);
					heartbeat.closeUnsafe();
				}
				send(data);
			},
		});
	}
	function comesBack(way: WayBack | "still hidden") {
		return Effect.sync(() => {
			document.visibilityState = way === "still hidden" ? "hidden" : "visible";
			for (const { wake } of listeners.filter((listener) => listener.way === (way === "still hidden" ? "visibilitychange" : way))) {
				wake();
			}
		});
	}
	const computer = {
		heartbeat: heartbeat.await,
		runtime,
		signsIn: (next: string) => {
			session.person = next;
		},
		url: network.url,
		verbs: {
			acknowledgesNothing: () =>
				Effect.sync(() => {
					session.acknowledges = false;
				}),
			comesBack,
			connections: () =>
				Effect.sync(() => ({
					listening: listeners.length > 0,
					open: sockets.filter(({ readyState }) => readyState === NodeWs.WebSocket.OPEN).length,
					opened: sockets.length,
				})),
			// The connection is dead, and neither end is told.
			entersTunnel: () =>
				Effect.sync(() => {
					online.closeUnsafe();
					for (const socket of sockets) {
						deaf.add(socket);
						answered(socket);
						if (socket.readyState === NodeWs.WebSocket.OPEN) {
							socket.pause();
						}
					}
				}),
			losesConnection: () => Effect.andThen(Effect.sync(network.disconnect), offline.await),
			networkReturns: () => Effect.sync(network.online),
			received: (word: string) => Effect.sync(() => received.some((frame) => frame.includes(word))),
			reconnects: () => Effect.andThen(Effect.sync(network.online), Effect.andThen(passes(app, "500 millis"), online.await)),
			timePasses: (duration: Duration.Input) => passes(app, duration),
			untilOffline: () => offline.await,
			untilOnline: () => online.await,
			waitsOut: (...waits: readonly Duration.Input[]) =>
				Effect.forEach(waits, (wait) => Effect.andThen(untilTimer(wait), passes(app, wait)), { discard: true }),
		},
		webSocketConstructor: Layer.succeed(Socket.WebSocketConstructor, dial),
	};
	app.computers.push(computer);
	return computer;
});

export type Computer = Effect.Success<ReturnType<typeof openComputer>>;
