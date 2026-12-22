import { Effect } from "effect";
import { deleteQueue } from "#server/adapters/deleteQueue.ts";
import { refreshQueueStats } from "#server/adapters/refreshQueueStats.ts";
import { retry } from "#server/adapters/retry.ts";
import { runScheduleNow } from "#server/adapters/runScheduleNow.ts";
import { unschedule } from "#server/adapters/unschedule.ts";
import { enqueuePayload } from "#server/enqueuePayload.ts";
import { PgBoss } from "#server/PgBoss.ts";
import type { PgBossService } from "#server/service.ts";

export const makeService = Effect.map(PgBoss, (boss): PgBossService => {
	const onClient = Effect.provideService(PgBoss, boss);
	return {
		deleteQueue: (queue) => onClient(deleteQueue(queue)),
		enqueue: (queue, payload, options) => onClient(enqueuePayload(queue, payload, options)),
		refreshQueueStats: (queue) => onClient(refreshQueueStats(queue)),
		retry: (queue, id) => onClient(retry(queue, id)),
		runScheduleNow: (schedule) => onClient(runScheduleNow(schedule)),
		unschedule: (schedule) => onClient(unschedule(schedule)),
	};
});
