import { Clock, Duration, Effect, Exit, Predicate, Scope } from "effect";
import { isSqlError } from "effect/sql/SqlError";
import { backoff } from "@shivaedev/errors/backoff.ts";
import { registerClock } from "#adapters/registerClock.ts";
import { makeWorkerRelease } from "#makeWorkerRelease.ts";
import { readPostgresRelease } from "#postgresRelease.ts";
import { releaseWorkers } from "#releaseWorkers.ts";

function isCloseable(scope: Scope.Scope): scope is Scope.Closeable {
	return Predicate.hasProperty(scope, "~effect/Scope/Closeable") && scope["~effect/Scope/Closeable"] === "~effect/Scope/Closeable";
}

export const coordinateWorkerRelease = Effect.fn("Sql.coordinateWorkerRelease")(function* (
	release: string,
	pollInterval: Duration.Input = "1 second",
	table = "effect_sql_migrations",
) {
	const gate = yield* makeWorkerRelease();
	const owningScope = yield* Effect.scope;
	if (!isCloseable(owningScope)) {
		return yield* Effect.die(new Error("Worker release coordination requires a closeable owning scope"));
	}
	const scope = owningScope;
	const interval = Duration.toMillis(pollInterval);
	const rows = yield* releaseWorkers(release, interval * 5, table);
	let claimed = false;
	let renewedAt = 0;
	let registered = false;
	const remove = Effect.suspend(() => (claimed ? rows.remove : Effect.void)).pipe(
		Effect.andThen(
			Effect.sync(() => {
				claimed = false;
			}),
		),
	);
	function renewing<A, E, R>(row: Effect.Effect<A, E, R>) {
		return Effect.flatMap(Clock.currentTimeMillis, (now) =>
			Effect.tap(row, () =>
				Effect.sync(() => {
					renewedAt = now;
				}),
			),
		);
	}
	const heartbeat = Effect.suspend(() => (claimed ? renewing(rows.heartbeat) : Effect.void));
	// Another release may start its workers once this process's row is five intervals old, so without the database ours stop before that
	// and claim the row again when it is back.
	const stopBeforeExpiry = Effect.gen(function* () {
		if (claimed && (yield* Clock.currentTimeMillis) - renewedAt > interval * 2) {
			yield* gate.setActive(false).pipe(Effect.orDie);
			claimed = false;
		}
	});
	// A process claims a row only once a worker registers, so a host without workers never holds back another release's takeover.
	const check = Effect.gen(function* () {
		const owner = yield* readPostgresRelease(table);
		if (owner?.release !== release) {
			yield* gate.setActive(false).pipe(Effect.orDie);
			yield* remove;
		} else if (!claimed && registered) {
			claimed = yield* renewing(rows.claim);
			if (claimed) {
				yield* gate.setActive(true).pipe(Effect.orDie);
			}
		}
		return owner?.release;
	}).pipe(Effect.tapError(() => stopBeforeExpiry));
	const poll = Effect.asVoid(check);
	const firstPoll = check.pipe(
		Effect.flatMap((recorded) =>
			recorded === release
				? Effect.void
				: Effect.logWarning(`Workers wait for database release ${release} to be recorded`).pipe(
						Effect.annotateLogs({ recordedRelease: recorded ?? "none" }),
					),
		),
	);
	function tick<A, E, R>(name: string, effect: Effect.Effect<A, E, R>) {
		return effect.pipe(
			Effect.tapCause((cause) => Effect.logWarning(`Worker release ${name} failed`, cause)),
			Effect.retry({ schedule: backoff(interval / 4, interval * 2), while: isSqlError }),
		);
	}
	function closeOnFailure<E, R>(name: string, effect: Effect.Effect<unknown, E, R>) {
		return effect.pipe(
			Effect.catchCause((cause) =>
				Effect.logError(`Worker release ${name} stopped; closing worker scope`, cause).pipe(
					Effect.andThen(Scope.close(scope, Exit.failCause(cause))),
				),
			),
			Scope.provide(scope),
			Effect.forkIn(scope),
		);
	}
	function loop<E, R>(name: string, effect: Effect.Effect<unknown, E, R>) {
		return closeOnFailure(name, Effect.forever(Effect.sleep(pollInterval).pipe(Effect.andThen(tick(name, effect)))));
	}
	yield* Scope.addFinalizer(
		scope,
		gate.setActive(false).pipe(
			Effect.orDie,
			Effect.andThen(remove),
			Effect.tapCause((cause) => Effect.logError("Worker release cleanup failed", cause)),
			Effect.orDie,
		),
	);
	// Heartbeats continue while offWork waits for active jobs to finish.
	yield* loop("heartbeat", heartbeat);
	yield* closeOnFailure(
		"poll",
		gate.service.awaitRegistration().pipe(
			Effect.andThen(
				Effect.sync(() => {
					registered = true;
				}),
			),
			Effect.andThen(tick("poll", firstPoll)),
		),
	);
	yield* loop("poll", poll);
	yield* registerClock({ heartbeat, poll }).pipe(Scope.provide(scope));
	return gate.service;
});
