import { Effect, Fiber } from "effect";
import { TestClock } from "effect/testing";
import type { DatabaseEngine } from "#test/postgres/databaseEngine.ts";
import { runningIn, type StartOptions, startRuntime, until } from "#test/postgres/engine.ts";
import { type Registration, untilWork } from "#test/workers.ts";

type Tell = (line: string) => void;

export function teardownVerbs(engine: DatabaseEngine, tell: Tell) {
	return {
		clientLifecycle: () =>
			Effect.sync(() => ({ created: engine.clientsCreated, stopped: engine.pgBossStops.filter((stop) => stop === "stop").length })),
		drainTimePasses: (millis: number) => {
			tell(`${millis}ms of the worker drain budget pass`);
			return TestClock.adjust(millis);
		},
		interruptStart: (name: string) => {
			tell(`${name} is told to give up starting`);
			return Effect.suspend(() => {
				const fiber = engine.starting.get(name);
				return fiber === undefined ? Effect.die(new Error(`${name} never began to start`)) : Effect.forkScoped(Fiber.interrupt(fiber));
			});
		},
		shutdown: (name: string) =>
			Effect.sync(() => {
				const fiber = engine.stopping.get(name);
				if (fiber === undefined) {
					return "never asked to stop";
				}
				return fiber.pollUnsafe() === undefined ? "still stopping" : "stopped";
			}),
		startInBackground: (name: string, jobs: readonly Registration[], options?: StartOptions) => {
			tell(`${name} begins to start the jobs runtime`);
			return Effect.map(Effect.forkScoped(startRuntime(engine, name, jobs, options)), (fiber) => engine.starting.set(name, fiber));
		},
		stopInBackground: (name: string) => {
			tell(`${name} starts stopping`);
			return Effect.suspend(() => Effect.forkScoped(runningIn(engine, name).stop)).pipe(
				Effect.flatMap((fiber) =>
					Effect.sync(() => {
						engine.stopping.set(name, fiber);
						engine.runtimes.delete(name);
					}),
				),
			);
		},
		untilDeadlocked: (count: number) => {
			tell(`wait until PostgreSQL has rolled back ${count} queue creations`);
			return untilWork(engine.work, () => (engine.deadlocks >= count ? true : undefined)).pipe(Effect.timeout("20 seconds"));
		},
		untilPgBossStopsWorking: () => {
			tell("wait until pg-boss is asked to stop working");
			return until(
				engine,
				"pg-boss is asked to stop working",
				Effect.sync(() => (engine.pgBossStops.length > 0 ? true : undefined)),
			);
		},
		untilStarted: (name: string) => {
			tell(`wait until ${name} has started`);
			return Effect.suspend(() => {
				const fiber = engine.starting.get(name);
				return fiber === undefined ? Effect.die(new Error(`${name} never began to start`)) : Fiber.join(fiber).pipe(Effect.timeout("20 seconds"));
			});
		},
		untilStopped: (name: string) => {
			tell(`wait until ${name} has stopped`);
			return Effect.suspend(() => {
				const fiber = engine.stopping.get(name);
				return fiber === undefined ? Effect.die(new Error(`${name} was never asked to stop`)) : Fiber.join(fiber).pipe(Effect.timeout("20 seconds"));
			});
		},
		untilWorkersDrain: (count: number) => {
			tell(`wait until pg-boss is asked to drain ${count} worker registrations`);
			return until(
				engine,
				`${count} worker registrations are draining`,
				Effect.sync(() => (engine.pgBossStops.filter((stop) => stop.startsWith("stop working ")).length >= count ? true : undefined)),
			);
		},
	};
}
