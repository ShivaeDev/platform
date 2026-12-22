import { Cause, Deferred, Duration, Effect, Exit, Fiber, Layer, Queue, Scope } from "effect";
import type { SqlError } from "effect/sql/SqlError";
import * as TestClock from "effect/testing/TestClock";
import type { SyncToken } from "@shivaedev/changes/syncToken.ts";
import { randomDraw } from "@shivaedev/test-story/server/randomDraw.ts";
import { untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { type PostgresChangeClient, type PostgresNotification, postgresChanges } from "#postgresChanges.ts";
import type { ChangeFeedEngine } from "#test/changeFeedEngine.ts";
import { instrumentedClient } from "#test/changeFeedListener.ts";
import { endingOf } from "#test/outcome.ts";

export function startFeed(engine: ChangeFeedEngine, channel: string, client: PostgresChangeClient) {
	const resync = Effect.sync(() => {
		engine.heard.push("everything");
		return 0;
	});
	function synced(token: SyncToken) {
		return Effect.sync(() => engine.heard.push(`sync token ${token.id} of ${token.client}`));
	}
	return Layer.build(postgresChanges({ ...engine.timing.current, channel, client, resync, synced })).pipe(
		Effect.tap((binding) =>
			Effect.sync(() => {
				engine.binding.current = binding;
			}),
		),
		Effect.provideService(Scope.Scope, engine.feedScope),
		// At the middle of Effect's random range the jittered reconnect waits exactly its base delay.
		Effect.provide(randomDraw(0.5)),
	);
}

function stallingClient(engine: ChangeFeedEngine, phase: "acquisition" | "heartbeat", stalled: Deferred.Deferred<void>): PostgresChangeClient {
	const { client } = engine;
	function listen(channel: string) {
		return Effect.gen(function* () {
			if (phase === "heartbeat") {
				yield* client.listen(channel);
			}
			yield* Deferred.succeed(stalled, undefined);
			return yield* phase === "acquisition" ? Effect.never : Queue.unbounded<PostgresNotification, SqlError>();
		});
	}
	return new Proxy(client, { get: (target, key, receiver) => (key === "listen" ? listen : Reflect.get(target, key, receiver)) });
}

function deepestReason(cause: string) {
	const reasons = [...cause.matchAll(/\[cause\]: (?:[\w/]+Error: |Error: )?(?<reason>.+)/gu)].map((match) => match.groups?.reason ?? "");
	return reasons.at(-1) ?? cause.split("\n")[0] ?? "";
}

function logLine(entry: ChangeFeedEngine["logs"][number]) {
	const annotations = Object.entries(entry.annotations).map(([name, value]) => `${name} ${String(value)}`);
	const reason = deepestReason(Cause.pretty(entry.cause));
	return [
		`${entry.level}: ${String(entry.message)}`,
		...(annotations.length > 0 ? [`(${annotations.join(", ")})`] : []),
		...(reason === "" ? [] : [`after ${reason}`]),
	].join(" ");
}

export function listenerVerbs(engine: ChangeFeedEngine, tell: (line: string) => void) {
	const { client, controls, events } = engine;
	return {
		closeFeed: () =>
			Effect.gen(function* () {
				tell("the application closes the change feed while the listener cleanup stalls");
				const closing = yield* Effect.forkChild(Scope.close(engine.feedScope, Exit.void));
				yield* Queue.take(events.cleanups);
				yield* TestClock.adjust(engine.timing.current.heartbeatTimeout);
				return Exit.isSuccess(yield* Fiber.await(closing)) ? "closed" : "failed to close";
			}),
		listenerLog: () => Effect.sync(() => engine.logs.filter(({ level }) => level !== "Debug").map(logLine)),
		listenTimes: () => Effect.sync(() => controls.listenTimes.map((at) => `${(at - (controls.listenTimes[0] ?? at)) / 1000} s`)),
		loseListener: () =>
			Effect.suspend(() => {
				tell("PostgreSQL drops the listener's connection and refuses every LISTEN after it");
				controls.refusing = true;
				return controls.live === undefined ? Effect.void : Queue.failCause(controls.live, Cause.die(new Error("connection lost")));
			}),
		reconnectsAfter: (wait: Duration.Input) =>
			Effect.gen(function* () {
				tell(`PostgreSQL accepts LISTEN again, and the listener reconnects after a wait of ${Duration.format(Duration.fromInputUnsafe(wait))}`);
				controls.refusing = false;
				controls.silent = false;
				yield* untilTimer(wait);
				yield* TestClock.adjust(wait);
				yield* Queue.take(events.listeners);
				// The monitor sleeps to its next heartbeat only after its own heartbeat confirmed the connection.
				yield* untilTimer(engine.timing.current.heartbeatInterval);
			}),
		reconnectWaitsPass: (...waits: readonly Duration.Input[]) =>
			Effect.forEach(
				waits,
				(wait) => {
					tell(`a reconnect wait of ${Duration.format(Duration.fromInputUnsafe(wait))} passes`);
					return untilTimer(wait).pipe(Effect.andThen(TestClock.adjust(wait)));
				},
				{ discard: true },
			),
		silenceListener: () =>
			Effect.gen(function* () {
				const { heartbeatInterval, heartbeatTimeout } = engine.timing.current;
				tell("the listener's connection dies without a word, and PostgreSQL refuses every LISTEN after it");
				controls.silent = true;
				controls.refusing = true;
				yield* TestClock.adjust(heartbeatInterval);
				yield* untilTimer(heartbeatTimeout);
				yield* TestClock.adjust(heartbeatTimeout);
			}),
		startFeedListeningOn: (channel: string) =>
			Effect.suspend(() => {
				tell(`the change feed starts listening on ${JSON.stringify(channel)}`);
				return endingOf(startFeed(engine, channel, instrumentedClient(client, controls, events, engine.stalledCleanup)));
			}),
		startFeedWhoseListenStalls: (phase: "acquisition" | "heartbeat") =>
			Effect.gen(function* () {
				tell(`the change feed starts, and its first LISTEN stalls in its ${phase} past the heartbeat timeout`);
				const stalled = yield* Deferred.make<void>();
				const starting = yield* Effect.forkChild(endingOf(startFeed(engine, engine.channel, stallingClient(engine, phase, stalled))));
				yield* Deferred.await(stalled);
				yield* TestClock.adjust(engine.timing.current.heartbeatTimeout);
				return yield* Fiber.join(starting);
			}),
	};
}
