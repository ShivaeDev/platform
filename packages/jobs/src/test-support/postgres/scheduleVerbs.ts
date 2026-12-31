import { Effect, Option, Schema } from "effect";
import type { ScheduleDefinition } from "#server/definition.ts";
import type { DatabaseEngine } from "#test/postgres/databaseEngine.ts";
import { runningIn } from "#test/postgres/engine.ts";

export function scheduleVerbs(engine: DatabaseEngine, tell: (line: string) => void) {
	return {
		runScheduleNow: (name: string, schedule: ScheduleDefinition, as: string) => {
			tell(`${name} runs ${schedule.name} now as ${as}`);
			return Effect.gen(function* () {
				const sent = yield* Effect.provideContext(schedule.runNow, runningIn(engine, name).services);
				const id = Option.getOrThrow(sent);
				engine.labels.set(id, as);
				engine.jobs.set(as, { id, queue: { name: schedule.name, schema: Schema.Null } });
			});
		},
	};
}
