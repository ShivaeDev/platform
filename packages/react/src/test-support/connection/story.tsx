import { Effect, Queue } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { TestClock } from "effect/testing";
import { LiveConnection } from "@shivaedev/contract/automaticLive.ts";
import { activityScreenSignal, clientActivity } from "@shivaedev/contract/clientActivity.ts";
import { querySignals } from "@shivaedev/contract/querySignals.ts";
import { expectCaughtError } from "@shivaedev/test-story/server/consoleErrorGuard.ts";
import { rpcSocketHost } from "@shivaedev/test-story/server/rpcSocketHost.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import { ConnectionProvider } from "#client/useConnectionStatus.ts";
import { connect } from "#test/connection/connect.ts";
import { Api } from "#test/connection/feature.ts";
import { noteHandlers } from "#test/connection/noteHandlers.ts";
import { UnprovidedStatus, View } from "#test/connection/View.tsx";
import { Screen } from "#test/Screen.ts";

export const connections = storyKit({
	clock: "test",
	*create() {
		const handlers = yield* noteHandlers;
		const host = yield* rpcSocketHost(Api, handlers.layer);
		const connection = yield* connect(host.url);
		const screen = new Screen(() => undefined);
		const view = yield* screen.open(
			<ConnectionProvider client={connection.client}>
				<View {...connection} />
			</ConnectionProvider>,
		);
		const run = Effect.runPromiseWith(yield* Effect.context());
		const activity = clientActivity(connection.client);
		return { activity, connection, handlers, host, run, screen, view };
	},
	inspect: ({ view }) => ({ html: view.container.innerHTML }),
	name: "client connection screen",
	stages: ["screen"],
	verbs: ({ activity, connection, handlers, host, run, screen, view }, story) => {
		screen.tell = story.tell;
		function status(value: "live" | "reconnecting") {
			return until(activity, (state) => state.connectionStatus === value, { name: `client ${value}` });
		}
		function nextQueryAnswers() {
			return Effect.all(
				[connection.notes, connection.summary].map((api) => {
					const signals = querySignals(api.get.query());
					const before = view.registry.get(signals).completed;
					const live = until(AtomRegistry.toStream(view.registry, api[LiveConnection].status), ({ connection: state }) => state === "live", {
						name: "resumed subscription",
					});
					return until(AtomRegistry.toStream(view.registry, signals), ({ completed }) => completed > before, { name: "resumed query" }).pipe(
						Effect.andThen(live),
					);
				}),
			);
		}
		return {
			activityStatus: () => Effect.map(activity.current, (state) => state.connectionStatus),
			closeNote: () =>
				screen
					.act("close the primary note query", () => {
						const button = [...view.container.querySelectorAll("button")].find((candidate) => candidate.textContent?.trim() === "Close note");
						if (button === undefined) {
							throw new Error("Missing close button");
						}
						button.click();
					})
					.pipe(Effect.andThen(Queue.take(handlers.closed))),
			dropSocket: () =>
				screen.act("drop the socket and hold the next handshake", () =>
					run(host.hold.pipe(Effect.andThen(host.drop), Effect.andThen(Queue.take(connection.events)), Effect.andThen(host.held))),
				),
			outagePasses: () =>
				screen.act("thirty seconds pass while the socket is unavailable", () =>
					run(TestClock.adjust("30 seconds").pipe(Effect.andThen(status("reconnecting")))),
				),
			refreshNote: () =>
				screen.act("refresh the note", async () => {
					const signals = querySignals(connection.notes.get.query());
					const before = view.registry.get(signals).completed;
					const button = [...view.container.querySelectorAll("button")].find((candidate) => candidate.textContent?.trim() === "Refresh note");
					if (button === undefined) {
						throw new Error("Missing refresh button");
					}
					button.click();
					await run(until(AtomRegistry.toStream(view.registry, signals), ({ completed }) => completed > before, { name: "refreshed query" }));
				}),
			refuseNote: () =>
				Effect.sync(() => {
					story.tell("the server refuses the note");
					handlers.notes.refused = true;
				}),
			renameNote: () =>
				Effect.sync(() => {
					story.tell("another client renames the note while disconnected");
					handlers.notes.title = "Changed while away";
				}),
			restoreSocket: () => screen.act("restore the socket", () => run(host.accept.pipe(Effect.andThen(Queue.take(connection.events))))),
			resume: (source: "online" | "visibilitychange") => {
				const answered = nextQueryAnswers();
				return screen
					.act(`the browser sends ${source}`, async () => {
						window.dispatchEvent(new Event(source));
						await run(answered);
					})
					.pipe(Effect.andThen(screenDriver({ activity: activityScreenSignal(activity), root: view.container, tell: story.tell }).settle()));
			},
			settleStatus: () => screen.act("the connection notice settles", () => run(TestClock.adjust("300 millis").pipe(Effect.andThen(status("live"))))),
			shown: () =>
				Effect.sync(() => ({
					connection: view.container.querySelector('[role="status"]')?.textContent,
					data: [...view.container.querySelectorAll("output")].map((output) => output.textContent),
					refusal: view.container.querySelector('[role="alert"]')?.textContent ?? "",
				})),
			statusWithoutProvider: () =>
				Effect.sync(() => story.tell("a screen outside any connection provider reads the connection status")).pipe(
					Effect.andThen(expectCaughtError((error) => error instanceof Error && error.message.startsWith("useConnectionStatus"))),
					Effect.flatMap((onCaughtError) => screen.open(<UnprovidedStatus />, { onCaughtError })),
					Effect.map((root) => root.container.querySelector('[role="alert"]')?.textContent ?? "no refusal"),
				),
		};
	},
});
export const watching = connections.trait("screen", "two bindings show their live data", function* ({ connection, run, screen, view }) {
	yield* screen.act("wait for the socket and both queries", () =>
		run(
			Effect.gen(function* () {
				yield* Queue.take(connection.events);
				yield* AtomRegistry.getResult(view.registry, connection.notes.get.query());
				yield* AtomRegistry.getResult(view.registry, connection.summary.get.query());
			}),
		),
	);
});
