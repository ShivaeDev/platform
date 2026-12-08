import { layerWebSocketConstructor } from "@effect/platform-node/NodeWS";
import { Effect, Layer } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as Socket from "effect/socket/Socket";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import type { Rendered } from "@shivaedev/test-story/client/adapters/react.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { deployUpdate } from "#client/deployUpdate.ts";
import { App, startHost } from "#test/deploy-update/host.ts";
import { View } from "#test/deploy-update/View.tsx";
import { Screen } from "#test/Screen.ts";
import { settleScreen } from "#test/settleScreen.ts";

export const deployStory = storyKit({
	*create() {
		const host = yield* Effect.promise(() => startHost("build-a"));
		const registry = AtomRegistry.make();
		const state: {
			host: Awaited<ReturnType<typeof startHost>>;
			view?: Rendered;
			reloads: string[];
		} = { host, reloads: [] };
		yield* Effect.addFinalizer(() =>
			Effect.promise(async () => {
				registry.dispose();
				await state.host.close();
			}),
		);
		const sockets: string[] = [];
		const webSocketConstructor = Layer.effect(
			Socket.WebSocketConstructor,
			Effect.map(Socket.WebSocketConstructor, (make) => (url, options) => {
				sockets.push(url);
				return make(url, options);
			}),
		).pipe(Layer.provide(layerWebSocketConstructor));
		const screen = new Screen(() => undefined);
		return { registry, screen, sockets, state, webSocketConstructor };
	},
	inspect: ({ screen, sockets, state }) => ({ ...screen.inspect(), reloads: state.reloads, sockets }),
	name: "loaded tab across deploys",
	stages: [],
	verbs: ({ registry, screen, sockets, state, webSocketConstructor }, story) => {
		screen.tell = story.tell;
		function container() {
			if (state.view === undefined) {
				throw new Error("Open the tab first");
			}
			return state.view.container;
		}
		function settle() {
			return settleScreen(
				container(),
				() =>
					container().querySelector("p")?.textContent !== "Application ready"
					|| (state.host.buildVersion !== undefined && container().querySelector("output")?.textContent === "Waiting for host"),
				story.tell,
			);
		}
		return {
			*openTab(loadedVersion: string) {
				window.location.href = state.host.url;
				const update = deployUpdate({
					loadedVersion,
					reload: () => {
						state.reloads.push("reload requested");
					},
					url: state.host.url,
					webSocketConstructor,
				});
				const {
					api: { app: api },
				} = makeClient({ app: App }, { url: state.host.url, webSocketConstructor });
				state.view = yield* screen.open(<View read={api.read.query()} registry={registry} update={update} />);
				yield* settle();
			},
			reload: () => screen.driver(container()).click({ name: "Reload application", role: "button" }),
			reloads: () => Effect.sync(() => state.reloads),
			*restart(version: string | undefined) {
				story.tell(`restart the host with build ${version ?? "unconfigured"} on the same port`);
				const port = state.host.port;
				yield* screen.act("the old host stops", state.host.close);
				state.host = yield* Effect.promise(() => startHost(version, port));
			},
			shown: () => Effect.sync(() => container().textContent),
			sockets: () => Effect.sync(() => sockets.map((url) => new URL(url).pathname)),
			status: () =>
				Effect.sync(() => ({
					available: container().querySelector("output")?.getAttribute("data-available"),
					version: container().querySelector("output")?.textContent,
				})),
			waitForVersion: (version: string) => settleScreen(container(), () => container().querySelector("output")?.textContent !== version, story.tell),
		};
	},
});
