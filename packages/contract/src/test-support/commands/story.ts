import { type Duration, Effect, Fiber, Queue, Result, Schema, Stream } from "effect";
import { RpcClientError } from "effect/rpc/RpcClientError";
import { TestClock } from "effect/testing";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import { untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { isClientSettled } from "#clientActivity.ts";
import { runningCommands } from "#runningCommands.ts";
import { commandEngine } from "#test/commands/engine.ts";
import { settled } from "#test/settled.ts";

// The client's status debounce, which a status trait lets pass so a later timer of this length is the next status change.
const STATUS_DEBOUNCE = "300 millis";

export const commands = storyKit({
	clock: "test",
	create: () => commandEngine,
	inspect: ({ counter, host }) => Effect.map(host.handshakes, (handshakes) => ({ ...counter, handshakes })),
	name: "commands across reconnect",
	stages: ["connection", "view"],
	verbs: (engine, story) => ({
		add: (amount: number) =>
			Effect.gen(function* () {
				story.tell(`the client adds ${amount}`);
				const { client, run } = engine.connection();
				engine.state.command = yield* run(client.api.counter.add.run({ amount })).pipe(Effect.forkScoped);
			}),
		answer: () =>
			Effect.gen(function* () {
				const fiber = engine.state.command;
				if (fiber === undefined) {
					return yield* Effect.die("Issue a command first");
				}
				const result = yield* Fiber.join(fiber).pipe(Effect.result);
				if (Result.isSuccess(result)) {
					return `counter: ${result.success}`;
				}
				if (!Schema.is(RpcClientError)(result.failure)) {
					return yield* Effect.fail(result.failure);
				}
				return `${result.failure._tag}: ${result.failure.reason._tag}${result.failure.reason._tag === "SocketOpenError" ? ` ${result.failure.reason.kind}` : ""}`;
			}),
		cancel: () =>
			Effect.gen(function* () {
				story.tell("the caller interrupts the held command");
				const fiber = engine.state.command;
				if (fiber === undefined) {
					return yield* Effect.die("Issue a command first");
				}
				yield* Fiber.interrupt(fiber);
				yield* until(engine.connection().activity, (state) => state.connectionStatus !== "waiting-for-connection" && isClientSettled(state), {
					name: "cancelled command released",
				});
			}),
		drop: () =>
			Effect.gen(function* () {
				story.tell("the socket drops and the server holds the next handshake");
				yield* engine.host.hold;
				yield* engine.host.drop;
				yield* Queue.take(engine.events);
			}),
		executed: () => Effect.map(Queue.take(engine.executed), (value) => `counter: ${value}`),
		holdResponse: () => {
			story.tell("the server holds the next command response");
			engine.counter.holdResponse = true;
		},
		opened: () => Effect.map(engine.host.handshakes, (handshakes) => `${handshakes} socket handshakes`),
		pageCommands: () => Effect.sync(() => (engine.registry.get(runningCommands) ? "a command runs" : "no command runs")),
		pass: (milliseconds: number) => {
			story.tell(`${milliseconds} milliseconds pass`);
			return TestClock.adjust(milliseconds);
		},
		reconnectWaitsPass: (...waits: readonly Duration.Input[]) =>
			Effect.forEach(
				waits,
				(wait) => {
					story.tell(`the client waits ${wait} and tries the socket again`);
					return untilTimer(wait).pipe(Effect.andThen(TestClock.adjust(wait)), Effect.andThen(engine.host.nextHandshake));
				},
				{ discard: true },
			),
		refuseConnections: () =>
			Effect.gen(function* () {
				story.tell("the server refuses every handshake and the socket drops");
				// The connected trait's handshake is still queued; taking it lets each later wait see the handshake it causes.
				yield* engine.host.nextHandshake;
				yield* engine.host.refuse;
				yield* engine.host.drop;
			}),
		restore: () => {
			story.tell("the server accepts connections again");
			return engine.host.accept;
		},
		resume: (source: "native" | "online" | "visibilitychange" | "pageshow") => {
			story.tell(`the client resumes through ${source}`);
			if (source === "native") {
				engine.native.resume();
			} else {
				engine.browser.fire(source);
			}
		},
		settlement: () => Effect.map(engine.connection().activity.current, (state) => (isClientSettled(state) ? "settled" : "pending")),
		silence: () => {
			story.tell("the network silently stops delivering frames on the open socket");
			return engine.host.pause;
		},
		status: () => Effect.map(engine.connection().activity.current, (state) => state.connectionStatus),
		untilConnected: () =>
			Stream.fromQueue(engine.events).pipe(
				Stream.filter((event) => event === "connected"),
				Stream.runHead,
			),
		untilStatusDebounceStarts: () => {
			story.tell("the value query's subscription reports reconnecting and the client starts debouncing its status");
			return untilTimer(STATUS_DEBOUNCE);
		},
		untilWaiting: () => until(engine.connection().activity, (state) => state.connectionStatus === "waiting-for-connection", { name: "held command" }),
		value: () => {
			const { client, run } = engine.connection();
			return Effect.map(run(client.api.counter.value.run()), (value) => `counter: ${value}`);
		},
	}),
});

export function connected(custom = false, shared = false) {
	return connection(custom ? "a native socket protocol is supplied by the story" : "the default socket client is connected", custom, shared);
}

function connection(line: string, custom: boolean, shared: boolean) {
	return commands.trait("connection", line, function* (engine) {
		engine.state.connection = engine.connect(custom);
		const { client, run } = engine.connection();
		engine.registry.mount(client.runtime);
		yield* run(client.api.counter.value.run());
		yield* Queue.take(engine.events);
		if (shared) {
			engine.state.connection = engine.connect(true, engine.connection().protocol);
			const peer = engine.connection();
			engine.registry.mount(peer.client.runtime);
			yield* peer.run(peer.client.api.counter.value.run());
		}
	});
}

export function showingValue() {
	return commands.trait("view", "the client shows the counter's value query and its settled live connection status", function* (engine) {
		const { activity, client } = engine.connection();
		const view = client.api.counter.value.query();
		engine.registry.mount(view);
		yield* settled(engine.registry, view);
		engine.registry.mount(activity.connectionStatus);
		yield* untilTimer(STATUS_DEBOUNCE);
		yield* TestClock.adjust(STATUS_DEBOUNCE);
	});
}
