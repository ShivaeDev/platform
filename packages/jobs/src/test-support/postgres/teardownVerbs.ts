import { Effect, Fiber } from "effect";
import { TestClock } from "effect/testing";
import type { DatabaseEngine } from "#test/postgres/databaseEngine.ts";
import { runningIn, until } from "#test/postgres/engine.ts";

type Tell = (line: string) => void;

export function teardownVerbs(engine: DatabaseEngine, tell: Tell) {
	return {
		clientLifecycle: () =>
			Effect.sync(() => ({ created: engine.clientsCreated, stopped: engine.pgBossStops.filter((stop) => stop === "stop").length })),
		drainTimePasses: (millis: number) => {
			tell(`${millis}ms of the worker drain budget pass`);
			return TestClock.adjust(millis);
		},
		shutdown: (name: string) =>
			Effect.sync(() => {
				const fiber = engine.stopping.get(name);
				if (fiber === undefined) {
					return "never asked to stop";
				}
				return fiber.pollUnsafe() === undefined ? "still stopping" : "stopped";
			}),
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
		untilPgBossStopsWorking: () => {
			tell("wait until pg-boss is asked to stop working");
			return until(
				engine,
				"pg-boss is asked to stop working",
				Effect.sync(() => (engine.pgBossStops.length > 0 ? true : undefined)),
			);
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
