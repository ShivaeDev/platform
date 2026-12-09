import { Clock, Deferred, Duration, Effect, Option, Pull, Queue, Random, Schedule, Scope } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { SqlClient } from "effect/sql";
import type { SqlError } from "effect/sql/SqlError";
import { backoff } from "@shivaedev/errors/backoff.ts";
import { decodeKeys, decodeSync, resyncPayload, SYNC_PREFIX } from "#notifyPayload.ts";
import { PostgresChangeListener } from "#PostgresChangeListener.ts";
import { PostgresChangeResync } from "#PostgresChangeResync.ts";
import { PostgresChangeSync } from "#PostgresChangeSync.ts";
import { PostgresListenerError } from "#PostgresListenerError.ts";
import type { PostgresChangesOptions } from "#postgresChanges.ts";

function listenerScope(timeout: Duration.Input) {
	// Release the native connection alongside listener cleanup, even when a listener finalizer stalls.
	return Effect.acquireRelease(Scope.make("parallel"), (scope, exit) =>
		Effect.suspend(() => Scope.closeUnsafe(scope, exit) ?? Effect.void).pipe(Effect.interruptible, Effect.timeoutOption(timeout), Effect.asVoid),
	);
}

export const listenForChanges = Effect.fn("Sql.listenForChanges")(function* (
	options: Omit<PostgresChangesOptions, "client" | "listenerClient" | "resync" | "synced">,
) {
	const ready = yield* Deferred.make<void, SqlError | PostgresListenerError>();
	const reactivity = yield* Reactivity.Reactivity;
	const client = yield* SqlClient.SqlClient;
	const listener = yield* PostgresChangeListener;
	const { resync } = yield* PostgresChangeResync;
	const { synced } = yield* PostgresChangeSync;
	const { channel } = options;
	const timeout = options.heartbeatTimeout ?? "10 seconds";
	function deadline<A, E, R>(effect: Effect.Effect<A, E, R>) {
		return effect.pipe(
			Effect.timeoutOrElse({
				duration: timeout,
				orElse: () => Effect.fail(new PostgresListenerError({ connectionSetting: options.connectionSetting ?? "client" })),
			}),
		);
	}
	let lostAt: number | undefined;
	const stepping = Schedule.toStep(backoff("1 second", "10 seconds"));
	let step: Effect.Success<typeof stepping> | undefined;
	const reconnectWait = Effect.fnUntraced(function* (cause: unknown) {
		step ??= yield* stepping;
		// The backoff never ends, so its step never reports done; the zero wait only answers the type.
		const [, wait] = yield* step(yield* Clock.currentTimeMillis, cause).pipe(
			Pull.catchDone(() => Effect.succeed([undefined, Duration.zero] as const)),
		);
		yield* Effect.sleep(wait);
	});
	const attempt = Effect.scoped(
		Effect.gen(function* () {
			const scope = yield* listenerScope(timeout);
			const notifications = yield* listener.listen(channel).pipe(Scope.provide(scope), deadline);
			const token = JSON.stringify({ heartbeat: `${yield* Random.nextInt}:${yield* Random.nextInt}` });
			let ack = yield* Deferred.make<void>();
			function receive(payload: string) {
				if (payload === token) {
					return Effect.asVoid(Deferred.succeed(ack, undefined));
				}
				if (payload === resyncPayload) {
					return Effect.asVoid(resync);
				}
				if (payload.startsWith(SYNC_PREFIX)) {
					return Option.match(decodeSync(payload), { onNone: () => Effect.void, onSome: ({ sync }) => synced(sync) });
				}
				if (!payload.startsWith("[")) {
					return Effect.void;
				}
				return decodeKeys(payload).pipe(
					Effect.flatMap((keys) => Effect.sync(() => reactivity.invalidateUnsafe(keys))),
					Effect.catchCause(() => resync),
				);
			}
			const listening = Effect.forever(
				Effect.flatMap(Queue.takeAll(notifications), (batch) =>
					Effect.forEach(batch, (notification) => receive(notification.payload), { discard: true }),
				),
			);
			const send = Effect.asVoid(client`select pg_notify(${channel}, ${token})`);
			const monitor = Effect.gen(function* () {
				yield* Effect.andThen(send, Deferred.await(ack)).pipe(deadline);
				const streamCount = yield* resync;
				if (lostAt !== undefined) {
					const downtimeMs = (yield* Clock.currentTimeMillis) - lostAt;
					yield* Effect.logInfo("PostgreSQL change listener recovered; resynchronized live streams").pipe(
						Effect.annotateLogs({ downtimeMs, streamCount }),
					);
					lostAt = undefined;
				}
				yield* Deferred.succeed(ready, undefined);
				step = undefined;
				while (true) {
					yield* Effect.sleep(options.heartbeatInterval ?? "5 seconds");
					ack = yield* Deferred.make<void>();
					yield* Effect.andThen(send, Deferred.await(ack)).pipe(deadline);
				}
			});
			yield* Effect.raceFirst(listening, monitor);
		}).pipe(Effect.onExit(() => resync)),
	);
	yield* Effect.forever(
		attempt.pipe(
			Effect.catchCause((cause) =>
				Effect.gen(function* () {
					if (!(yield* Deferred.isDone(ready))) {
						yield* Effect.logError("PostgreSQL change listener startup failed", cause);
						yield* Deferred.failCause(ready, cause);
						return;
					}
					if (lostAt !== undefined) {
						yield* Effect.logDebug("PostgreSQL change listener reconnect failed; retrying");
						return;
					}
					lostAt = yield* Clock.currentTimeMillis;
					yield* Effect.logWarning("PostgreSQL change listener lost; resynchronizing live streams");
				}).pipe(Effect.andThen(reconnectWait(cause))),
			),
		),
	).pipe(Effect.forkScoped);
	yield* Deferred.await(ready);
});
