import { Effect, Option } from "effect";
import type { ScheduleDefinition } from "#server/definition.ts";
import { PgBossNotFoundError, toPgBossError } from "#server/error.ts";
import { PgBoss } from "#server/PgBoss.ts";

export const runScheduleNow = Effect.fn("PgBossOperations.runScheduleNow")(function* (
	schedule: Pick<ScheduleDefinition, "name" | "scheduleOptions">,
) {
	const { client } = yield* PgBoss;
	const key = schedule.scheduleOptions.key ?? "";
	return yield* Effect.tryPromise({
		catch: (error) => (error instanceof PgBossNotFoundError ? error : toPgBossError("runScheduleNow", error, schedule.name)),
		try: async () => {
			const [registered] = await client.getSchedules(schedule.name, key);
			if (registered === undefined) {
				throw new PgBossNotFoundError({ key, operation: "runScheduleNow", queue: schedule.name });
			}
			return Option.fromNullishOr(await client.send(registered.name, registered.data, { ...registered.options, startAfter: 0 }));
		},
	});
});
