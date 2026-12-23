import { Effect } from "effect";
import { retry } from "#server/adapters/retry.ts";
import { runScheduleNow } from "#server/adapters/runScheduleNow.ts";
import { enqueuePayload } from "#server/enqueuePayload.ts";
import { PgBoss } from "#server/PgBoss.ts";
import type { PgBossService } from "#server/service.ts";

export const makeService = Effect.map(PgBoss, (boss): PgBossService => {
	const onClient = Effect.provideService(PgBoss, boss);
	return {
		enqueue: (queue, payload, options) => onClient(enqueuePayload(queue, payload, options)),
		retry: (queue, id) => onClient(retry(queue, id)),
		runScheduleNow: (schedule) => onClient(runScheduleNow(schedule)),
	};
});
