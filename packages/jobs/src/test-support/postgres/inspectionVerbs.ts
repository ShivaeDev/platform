import { Effect } from "effect";
import type { QueueDefinition } from "#server/definition.ts";
import { decodeStoredData } from "#server/storedRows.ts";
import type { DatabaseEngine, StoryPayload } from "#test/postgres/databaseEngine.ts";
import { labelOf, runningIn } from "#test/postgres/engine.ts";

export function inspectionVerbs(engine: DatabaseEngine, tell: (line: string) => void) {
	return {
		inspectionChanged: (name: string) =>
			Effect.gen(function* () {
				const watch = engine.inspectionWatches.get(name);
				if (watch === undefined) {
					return yield* Effect.die(new Error(`${name} has no inspection watch`));
				}
				return (yield* watch.signal.revision) > watch.revision;
			}),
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
		untilInspectionChanges: (name: string) => {
			tell(`${name} waits for the inspection signal`);
			return Effect.gen(function* () {
				const watch = engine.inspectionWatches.get(name);
				if (watch === undefined) {
					return yield* Effect.die(new Error(`${name} has no inspection watch`));
				}
				yield* watch.signal.waitForChange(watch.revision).pipe(Effect.timeout("20 seconds"));
			});
		},
		watchInspection: (name: string) => {
			tell(`${name} watches the queues through inspection`);
			return Effect.gen(function* () {
				const signal = yield* runningIn(engine, name).inspection.changes();
				engine.inspectionWatches.set(name, { revision: yield* signal.revision, signal });
			});
		},
	};
}
