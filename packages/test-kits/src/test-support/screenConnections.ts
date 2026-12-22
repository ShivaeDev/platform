import { Effect, Fiber, Layer, Schema } from "effect";
import { constVoid } from "effect/Function";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { RpcClient } from "effect/rpc";
import { collection } from "@shivaedev/changes/keys.ts";
import { contract } from "@shivaedev/contract/contract.ts";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { connectionActivity } from "#contract/adapters/connectionActivity.ts";
import { heldReplies } from "#contract/heldReplies.ts";
import { layerLiveMemoryProtocol } from "#contract/liveMemoryProtocol.ts";

const board = collection("screen-connections-board", Schema.Number);
const Board = contract("board", {
	commands: [
		command("rename", { invalidates: () => [], payload: { value: Schema.String }, success: Schema.Void }),
		command("write", { invalidates: () => [board.item(1)], payload: { value: Schema.String }, success: Schema.Void }),
	],
	queries: [query("shown", { readPolicy: () => Effect.succeed(true), reads: () => [board.item(1)], success: Schema.String })],
});

function shownText(result: AsyncResult.AsyncResult<string, unknown>) {
	return AsyncResult.isSuccess(result) ? result.value : "loading";
}

interface ShownSession {
	close: () => void;
	send: (operation: "rename" | "write", value: string) => Effect.Effect<void, unknown>;
}

export const screenConnections = storyKit({
	*create() {
		const stored = { value: "First" };
		const handlers = Board.application.toLayer({
			"board.rename": () => Effect.void,
			"board.shown": () => Effect.sync(() => stored.value),
			"board.write": ({ value }) =>
				Effect.sync(() => {
					stored.value = value;
				}),
		});
		// One in-process host serves the screen's client and the other viewer, so a write either makes reaches the other's live query.
		const host = Layer.succeedContext(yield* Layer.build(layerLiveMemoryProtocol(Board, handlers)));
		const otherViewer = yield* RpcClient.make(Board, { flatten: true }).pipe(Effect.provide(host));
		// Each session renders in a registry of its own, and the screen shows only the session that connected last.
		const shownSession: ShownSession = { close: constVoid, send: () => Effect.die("Connect before you send a command") };
		yield* Effect.addFinalizer(() => Effect.sync(() => shownSession.close()));
		const network = yield* heldReplies(host);
		const connected = yield* connectionActivity(
			{
				connect: (session: string, sessionRegistry: AtomRegistry.AtomRegistry) =>
					makeClient({ board: Board }, { protocol: network.protocol, registry: sessionRegistry, url: `memory://board/${session}` }),
			},
			network.activity,
		);
		const root = document.createElement("main");
		document.body.append(root);
		yield* Effect.addFinalizer(() => Effect.sync(() => root.remove()));
		return { connected, network, otherViewer, root, shownSession, stored };
	},
	inspect: ({ root }) => ({ text: root.textContent }),
	name: "app screens that connect inside a session",
	stages: [],
	verbs: ({ connected, network, otherViewer, root, shownSession, stored }, story) => {
		const driver = screenDriver({ activity: connected.activity, root, sync: connected.sync, tell: story.tell });
		return {
			comesBack: (event: "online" | "visibilitychange") => {
				story.tell(`the person comes back to the page, which hears ${event}`);
				window.dispatchEvent(new Event(event));
				return driver.settle();
			},
			connects: (user: string) => {
				story.tell(`${user} signs in and the app connects and shows the board`);
				shownSession.close();
				const registry = AtomRegistry.make();
				const connection = connected.app.connect(user, registry);
				const section = document.createElement("section");
				root.append(section);
				const unsubscribe = registry.subscribe(
					connection.api.board.shown.query(),
					(result) => {
						section.textContent = shownText(result);
					},
					{ immediate: true },
				);
				shownSession.send = (operation, value) =>
					AtomRegistry.getResult(registry, connection.runtime.atom(connection.api.board[operation].run({ value })));
				shownSession.close = () => {
					unsubscribe();
					registry.dispose();
					section.remove();
				};
				return driver.settle();
			},
			holdsRepliesTo: (operation: string) =>
				Effect.map(network.holds(operation), ({ arrives, delivers }) => {
					story.tell(`the network holds each reply to ${operation}`);
					return {
						arrives,
						delivers: Effect.suspend(() => {
							story.tell(`the held replies to ${operation} arrive`);
							return Effect.andThen(delivers, driver.settle());
						}),
					};
				}),
			hosted: () => Effect.sync(() => stored.value),
			otherViewerWrites: (value: string) => {
				story.tell(`another viewer writes ${value} to the board`);
				return otherViewer("board.write", { value });
			},
			otherViewerWritesUnannounced: (value: string) => {
				story.tell(`another viewer writes ${value} to the board, and no news of it reaches the screen`);
				stored.value = value;
			},
			sends: Effect.fnUntraced(function* (operation: "rename" | "write", value: string) {
				story.tell(`the person sends ${operation} with ${value}`);
				const sent = yield* Effect.forkScoped(shownSession.send(operation, value), { startImmediately: true });
				yield* driver.settle();
				return () => Effect.sync(() => (Fiber.isFiber(sent) && sent.pollUnsafe() === undefined ? "waiting for its reply" : "done"));
			}),
			shown: () => Effect.sync(() => driver.text()),
			sync: () => driver.sync(),
		};
	},
});
