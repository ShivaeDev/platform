import { Effect } from "effect";
import type { ScheduleDefinition } from "#server/definition.ts";
import { PgBossNotFoundError, toPgBossError } from "#server/error.ts";
import { PgBoss } from "#server/PgBoss.ts";

export const unschedule = Effect.fn("PgBossOperations.unschedule")(function* (schedule: Pick<ScheduleDefinition, "name" | "scheduleOptions">) {
	const { client } = yield* PgBoss;
	const key = schedule.scheduleOptions.key ?? "";
	yield* Effect.tryPromise({
		catch: (error) => (error instanceof PgBossNotFoundError ? error : toPgBossError("unschedule", error, schedule.name)),
		try: async () => {
			if ((await client.getSchedule(schedule.name, key)) === null) {
				throw new PgBossNotFoundError({ key, operation: "unschedule", queue: schedule.name });
			}
			await client.unschedule(schedule.name, key);
		},
	});
});
