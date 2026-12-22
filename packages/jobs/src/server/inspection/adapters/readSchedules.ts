import { Effect } from "effect";
import { toPgBossError } from "#server/error.ts";
import { PgBoss } from "#server/PgBoss.ts";

export const readSchedules = Effect.fnUntraced(function* () {
	const { client } = yield* PgBoss;
	return yield* Effect.tryPromise({ catch: (error) => toPgBossError("inspect", error), try: () => client.getSchedules() });
});
