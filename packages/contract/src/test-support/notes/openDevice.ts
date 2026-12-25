import * as NodeWs from "@effect/platform-node/NodeWS";
import { Clock, Effect, Latch, Layer } from "effect";
import * as Socket from "effect/socket/Socket";
import { storyRuntime } from "@shivaedev/test-story/client/storyRuntime.ts";
import { randomDraw } from "@shivaedev/test-story/server/randomDraw.ts";
import { appResume, ResumeSource } from "#resume.ts";
import { SocketClock } from "#SocketClock.ts";
import { syntheticNative, syntheticWindow } from "#test/resumeSources.ts";

export const waysBack = ["visibilitychange", "online", "pageshow", "the phone's app"] as const;
export type WayBack = (typeof waysBack)[number] | "still hidden";

// The computer or phone of one person. Its app lives on the story's clock, where each new try waits exactly as long as the last one doubled.
export const openDevice = Effect.fnUntraced(function* (url: string, person: string) {
	const session = { person };
	const sockets: NodeWs.WebSocket[] = [];
	const received: string[] = [];
	const deaf = new Set<NodeWs.WebSocket>();
	let acknowledges = true;
	const unanswered = new Set<NodeWs.WebSocket>();
	const heartbeat = Latch.makeUnsafe(true);
	const online = Latch.makeUnsafe();
	const offline = Latch.makeUnsafe(true);
	const phone = syntheticNative();
	const tab = syntheticWindow();
	const runtime = yield* storyRuntime;
	runtime.addGlobalLayer(
		Layer.mergeAll(
			Layer.succeed(SocketClock, yield* Clock.Clock),
			Layer.succeed(ResumeSource, appResume({ native: phone.source, window: tab.window })),
			randomDraw(0.5),
		),
	);
	function answered(socket: NodeWs.WebSocket) {
		unanswered.delete(socket);
		if (unanswered.size === 0) {
			heartbeat.openUnsafe();
		}
	}
	function dial(address: string) {
		const socket = new NodeWs.WebSocket(address, { headers: { cookie: `person=${session.person}`, origin: url } });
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
				if (deaf.has(socket) || (!acknowledges && String(data).includes('"Ack"'))) {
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
	return {
		acknowledgesNothing: () => {
			acknowledges = false;
		},
		comesBack: (way: WayBack) => {
			if (way === "the phone's app") {
				phone.resume();
			} else if (way === "still hidden") {
				tab.fire("visibilitychange", "hidden");
			} else {
				tab.fire(way);
			}
		},
		connections: () => ({
			listening: phone.listeners.size + tab.listeners.size > 0,
			open: sockets.filter(({ readyState }) => readyState === NodeWs.WebSocket.OPEN).length,
			opened: sockets.length,
		}),
		// The connection is dead, and neither end is told.
		goesDeaf: () => {
			online.closeUnsafe();
			for (const socket of sockets) {
				deaf.add(socket);
				answered(socket);
				if (socket.readyState === NodeWs.WebSocket.OPEN) {
					socket.pause();
				}
			}
		},
		heartbeat: heartbeat.await,
		isOffline: offline.await,
		isOnline: online.await,
		received,
		runtime,
		signsIn: (next: string) => {
			session.person = next;
		},
		webSocketConstructor: Layer.succeed(Socket.WebSocketConstructor, dial),
	};
});

export type Device = Effect.Success<ReturnType<typeof openDevice>>;
