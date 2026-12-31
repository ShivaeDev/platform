import { Effect } from "effect";
import type { JobPayloadSchema, QueueWorker } from "#server/definition.ts";
import type { WorkerJob } from "#server/job.ts";
import { jobContext } from "#server/jobContext.ts";
import { decodeStoredData } from "#server/storedRows.ts";

export function runQueueWorker<R>(worker: QueueWorker<JobPayloadSchema & { readonly DecodingServices: R }, R>, job: WorkerJob<unknown>) {
	return Effect.flatMap(decodeStoredData(worker.queue, job.data), (payload) => worker.handler(payload, jobContext(job)));
}
