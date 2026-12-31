import { Effect, Option } from "effect";
import { PgBossNotFoundError, toPgBossError } from "#server/error.ts";
import { PgBoss } from "#server/PgBoss.ts";

export const runScheduleNow = Effect.fn("PgBossOperations.runScheduleNow")(function* (schedule: { readonly name: string }) {
	const { client } = yield* PgBoss;
	return yield* Effect.tryPromise({
		catch: (error) => (error instanceof PgBossNotFoundError ? error : toPgBossError("runScheduleNow", error, schedule.name)),
		try: async () => {
			const [registered] = await client.getSchedules(schedule.name);
			if (registered === undefined) {
				throw new PgBossNotFoundError({ queue: schedule.name });
			}
			return Option.fromNullishOr(await client.send(schedule.name));
		},
	});
});
