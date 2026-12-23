import { Clock, Context, Duration, Effect, Exit, Layer, Predicate, Schedule, Scope } from "effect";
import { isSqlError } from "effect/sql/SqlError";
import { backoff } from "@shivaedev/errors/backoff.ts";
import { registerClock } from "#adapters/registerClock.ts";
import { releaseWorkers } from "#releaseWorkers.ts";
import { WorkerRelease } from "#worker-release/service.ts";

function isCloseable(scope: Scope.Scope): scope is Scope.Closeable {
	return Predicate.hasProperty(scope, "~effect/Scope/Closeable") && scope["~effect/Scope/Closeable"] === "~effect/Scope/Closeable";
}

export const coordinateWorkerRelease = Effect.fn("Sql.coordinateWorkerRelease")(function* (
	release: string,
	pollInterval: Duration.Input = "1 second",
	table = "effect_sql_migrations",
) {
	const gate = Context.get(yield* Layer.build(WorkerRelease.layer), WorkerRelease);
	const owningScope = yield* Effect.scope;
	if (!isCloseable(owningScope)) {
		return yield* Effect.die(new Error("Worker release coordination requires a closeable owning scope"));
	}
	const scope = owningScope;
	const interval = Duration.toMillis(pollInterval);
	const rows = yield* releaseWorkers(release, interval * 5, table);
	let claimed = false;
	let answeredAt = 0;
	let registered = false;
	const heartbeat = Effect.suspend(() => (claimed ? rows.heartbeat : Effect.void));
	// Another release may start its workers once this process's row is five intervals old, so without the database ours stop before that
	// and claim the row again when it is back.
	const stopBeforeExpiry = Effect.gen(function* () {
		if (claimed && (yield* Clock.currentTimeMillis) - answeredAt > interval * 2) {
			yield* gate.setActive(false).pipe(Effect.orDie);
			claimed = false;
		}
	});
	const stepBack = gate.setActive(false).pipe(
		Effect.orDie,
		Effect.andThen(rows.remove),
		Effect.andThen(
			Effect.sync(() => {
				claimed = false;
			}),
		),
	);
	// The release that began last works. A process writes its row before it reads the others, so of two that start together at least one sees the
	// other, and only once a worker registers, so a host without workers never holds back another release's takeover.
	const poll = Effect.gen(function* () {
		if (!registered) {
			return;
		}
		const startedAt = yield* Clock.currentTimeMillis;
		let others = yield* rows.others;
		if (!(claimed || others.newer)) {
			yield* rows.claim;
			claimed = true;
			others = yield* rows.others;
		}
		if (others.newer) {
			yield* stepBack;
		} else if (!others.any) {
			yield* gate
				.setActive(true)
				.pipe(Effect.catch((error) => Effect.logError("Workers could not start; the next check tries again", error).pipe(Effect.andThen(stepBack))));
		}
		answeredAt = startedAt;
	}).pipe(Effect.tapError(() => stopBeforeExpiry));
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
	yield* Scope.addFinalizer(
		scope,
		gate.setActive(false).pipe(
			Effect.orDie,
			Effect.andThen(Effect.suspend(() => (claimed ? rows.remove : Effect.void))),
			Effect.tapCause((cause) => Effect.logError("Worker release cleanup failed", cause)),
			Effect.orDie,
		),
	);
	yield* closeOnFailure("heartbeat", tick("heartbeat", heartbeat).pipe(Effect.repeat(Schedule.spaced(pollInterval))));
	yield* closeOnFailure(
		"poll",
		gate.awaitRegistration().pipe(
			Effect.andThen(
				Effect.sync(() => {
					registered = true;
				}),
			),
			Effect.andThen(tick("poll", poll).pipe(Effect.repeat(Schedule.spaced(pollInterval)))),
		),
	);
	yield* registerClock({ heartbeat, poll }).pipe(Scope.provide(scope));
	return gate;
});
