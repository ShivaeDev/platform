import { Effect } from "effect";
import { changeSignal } from "#server/inspection/adapters/changeSignal.ts";

export const changes = Effect.fn("PgBossInspection.changes")(function* () {
	return yield* changeSignal();
});
