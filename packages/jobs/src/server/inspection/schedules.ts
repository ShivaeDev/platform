import { Effect } from "effect";
import { readSchedules } from "#server/inspection/adapters/readSchedules.ts";

export const schedules = Effect.fn("PgBossInspection.schedules")(function* () {
	return yield* readSchedules();
});
