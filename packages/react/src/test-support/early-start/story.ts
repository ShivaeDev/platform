import { createServer } from "node:http";
import { WebSocketServer } from "@effect/platform-node/NodeWS";
import { Effect, Queue } from "effect";
import * as Socket from "effect/socket/Socket";
import { pageWebSockets } from "@shivaedev/contract/pageWebSockets.ts";
import { SESSION_KEY } from "@shivaedev/identity/client/sessionKey.ts";
import { loopbackServer } from "@shivaedev/test-story/server/adapters/loopback.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { startEarly } from "#client/adapters/earlySession.ts";
import { makeAuth } from "#client/adapters/makeAuth.ts";

type Viewer = "alice" | "a visitor";

const HANDED_OVER = ["@shivaedev/contract/EarlySocket", "@shivaedev/react/EarlySession"];

// The sockets go first, because the server waits for them when it closes.
const listening = Effect.fnUntraced(function* (heard: string[], connections: Queue.Queue<void>, viewer: () => Viewer) {
	const server = createServer((_, response) => {
		heard.push("who is there?");
		response.setHeader("content-type", "application/json");
		response.end(JSON.stringify(viewer() === "alice" ? { session: { id: "1" }, user: { name: "alice" } } : null));
	});
	const url = yield* loopbackServer(server);
	const sockets = new WebSocketServer({ path: "/rpc", server }).on("connection", () => {
		heard.push("a connection");
		Queue.offerUnsafe(connections, undefined);
	});
	yield* Effect.addFinalizer(() =>
		Effect.sync(() => {
			for (const socket of sockets.clients) {
				socket.terminate();
			}
		}),
	);
	return url;
});

// A host that hears who asks and who connects, and a page of it on which the head script and the app run one after the other.
export const earlyStartStory = storyKit({
	clock: "test",
	*create() {
		const heard: string[] = [];
		const connections = yield* Queue.unbounded<void>();
		const page: { viewer: Viewer } = { viewer: "alice" };
		const url = yield* listening(heard, connections, () => page.viewer);
		window.location.href = `${url}/lists`;
		for (const name of HANDED_OVER) {
			Reflect.deleteProperty(globalThis, Symbol.for(name));
		}
		return { connections, heard, page, url };
	},
	inspect: ({ heard }) => ({ heard }),
	name: "a page's early start",
	stages: ["page"],
	verbs: ({ connections, heard, page, url }, story) => ({
		appAsks: () => {
			story.tell("the app asks who is there");
			return Effect.promise(() => makeAuth().client.getSession()).pipe(Effect.map(({ data }) => data?.user.name ?? "nobody"));
		},
		appConnects: () => {
			story.tell("the app connects");
			return Effect.gen(function* () {
				const socket = yield* Socket.makeWebSocket(`${url.replace("http", "ws")}/rpc`);
				yield* socket.reader;
				return "connected";
			}).pipe(Effect.scoped, Effect.provide(pageWebSockets));
		},
		connected: () => Queue.take(connections),
		heard: () => Effect.sync(() => [...heard]),
		opensThePage: (viewer: Viewer, remembered = false) =>
			Effect.sync(() => {
				story.tell(`${viewer} opens a page in a browser that ${remembered ? "remembers her" : "remembers nobody"}`);
				page.viewer = viewer;
				if (remembered) {
					localStorage.setItem(SESSION_KEY, "{}");
				}
				startEarly();
			}),
	}),
});
