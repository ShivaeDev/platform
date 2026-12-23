import { Effect } from "effect";
import type { QueueDefinition } from "#server/definition.ts";
import { decodeStoredData } from "#server/storedRows.ts";
import type { DatabaseEngine, StoryPayload } from "#test/postgres/databaseEngine.ts";
import { labelOf, runningIn } from "#test/postgres/engine.ts";

export function inspectionVerbs(engine: DatabaseEngine) {
	return {
		inspectJobs: (name: string, queue: Pick<QueueDefinition<string, StoryPayload>, "name" | "schema">) =>
			Effect.gen(function* () {
				const jobs = yield* runningIn(engine, name).inspection.storedJobs(queue);
				return yield* Effect.forEach(jobs, (job) =>
					Effect.map(decodeStoredData(queue, job.data), (data) => ({
						data,
						expireInSeconds: job.expireInSeconds,
						job: labelOf(engine, job.id),
						retentionSeconds: (job.keepUntil.getTime() - job.startAfter.getTime()) / 1000,
						state: job.state,
					})),
				);
			}),
	};
}
