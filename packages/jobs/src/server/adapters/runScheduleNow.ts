import { Effect, Option } from "effect";
import { callPgBoss } from "#server/adapters/callPgBoss.ts";
import { PgBossNotFoundError } from "#server/error.ts";

export const runScheduleNow = Effect.fn("PgBossOperations.runScheduleNow")(function* ({ name }: { readonly name: string }) {
	const [registered] = yield* callPgBoss("runScheduleNow", name, (client) => client.getSchedules(name));
	if (registered === undefined) {
		return yield* new PgBossNotFoundError({ queue: name });
	}
	return Option.fromNullishOr(yield* callPgBoss("runScheduleNow", name, (client) => client.send(name)));
});
