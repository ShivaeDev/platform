import { layerWebSocketConstructor } from "@effect/platform-node/NodeWS";
import { createMemoryHistory } from "@tanstack/react-router";
import { Effect, Queue } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { TestClock } from "effect/testing";
import { LiveConnection } from "@shivaedev/contract/automaticLive.ts";
import { liveBindings } from "@shivaedev/contract/composeBindings.ts";
import { connectionActivity } from "@shivaedev/test-kits/contract/adapters/connectionActivity.ts";
import { rpcSocketHost } from "@shivaedev/test-story/server/rpcSocketHost.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import { type AppConnection, clientApp } from "#client/app.ts";
import { SessionApp } from "#client/SessionApp.ts";
import { reportingRuntime } from "#test/connection/connect.ts";
import { Api } from "#test/connection/feature.ts";
import { noteHandlers } from "#test/connection/noteHandlers.ts";
import { noteModule } from "#test/routed-connection/noteModule.tsx";
import { Shell } from "#test/routed-connection/noteScreens.tsx";
import { Screen } from "#test/Screen.ts";

const ALICE = { user: { id: "alice", permissions: [] } };

export const moduleConnections = storyKit({
	clock: "test",
	*create() {
		const handlers = yield* noteHandlers;
		const host = yield* rpcSocketHost(Api, handlers.layer);
		const { events, runtime } = yield* reportingRuntime;
		const app = clientApp([noteModule], { runtime, url: host.url, webSocketConstructor: layerWebSocketConstructor });
		// The session app connects inside its own registry, so the kit keeps both to watch the subscription the screen reads.
		const opened: { connection?: AppConnection; registry?: AtomRegistry.AtomRegistry } = {};
		const connected = yield* connectionActivity({
			...app,
			connect: (session: unknown, registry: AtomRegistry.AtomRegistry) => {
				opened.registry = registry;
				opened.connection = app.connect(session, registry);
				return opened.connection;
			},
		});
		const signOut = Atom.fn<void>()(() => Effect.void);
		const screen = new Screen(() => undefined);
		const view = yield* screen.open(
			<SessionApp
				app={connected.app}
				auth={{ signOut }}
				history={createMemoryHistory({ initialEntries: ["/note"] })}
				recheck={() => undefined}
				session={ALICE}
				shell={Shell}
			/>,
		);
		const run = Effect.runPromiseWith(yield* Effect.context());
		return { activity: connected.activity(), events, host, opened, run, screen, view };
	},
	inspect: ({ view }) => ({ html: view.container.innerHTML }),
	name: "client module screen under a session app",
	stages: ["screen"],
	verbs: ({ activity, events, host, opened, run, screen, view }, story) => {
		screen.tell = story.tell;
		function status(value: "live" | "reconnecting") {
			return until(activity, (state) => state.connectionStatus === value, { name: `connection ${value}` });
		}
		function statusShown(label: string) {
			return view.container.querySelector(`[aria-label="${label}"]`)?.textContent ?? `no ${label.toLowerCase()}`;
		}
		return {
			browserOnline: () =>
				screen.act("the browser sends online and the note's subscription resumes", () => {
					const [note] = liveBindings(opened.connection);
					if (note === undefined || opened.registry === undefined) {
						throw new Error("The session app opened no live binding");
					}
					const resumed = until(AtomRegistry.toStream(opened.registry, note[LiveConnection].status), ({ connection }) => connection === "live", {
						name: "resumed subscription",
					});
					window.dispatchEvent(new Event("online"));
					return run(resumed);
				}),
			dropSocket: () =>
				screen.act("drop the socket and hold the next handshake", () =>
					run(host.hold.pipe(Effect.andThen(host.drop), Effect.andThen(Queue.take(events)), Effect.andThen(host.held))),
				),
			outagePasses: () =>
				screen.act("thirty seconds pass while the socket is unavailable", () =>
					run(TestClock.adjust("30 seconds").pipe(Effect.andThen(status("reconnecting")))),
				),
			restoreSocket: () => screen.act("restore the socket", () => run(host.accept.pipe(Effect.andThen(Queue.take(events))))),
			settleStatus: () => screen.act("the connection notice settles", () => run(TestClock.adjust("300 millis").pipe(Effect.andThen(status("live"))))),
			shown: () =>
				Effect.sync(() => ({
					note: view.container.querySelector("output")?.textContent ?? "no note",
					screen: statusShown("Screen connection"),
					shell: statusShown("Shell connection"),
				})),
		};
	},
});

export const noteOpen = moduleConnections.trait(
	"screen",
	"alice has the note module's screen open with its socket live",
	function* ({ activity, events, run, screen, view }) {
		yield* screen.act("wait for the socket", () => run(Queue.take(events)));
		yield* screen.driver(view.container, activity).settle();
	},
);
