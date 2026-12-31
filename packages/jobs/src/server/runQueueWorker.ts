import { Effect } from "effect";
import type { JobWithMetadata } from "pg-boss";
import type { JobPayloadSchema, QueueWorker } from "#server/definition.ts";
import { jobContext } from "#server/jobContext.ts";
import { decodeStoredData } from "#server/storedRows.ts";

export function runQueueWorker<R>(worker: QueueWorker<JobPayloadSchema & { readonly DecodingServices: R }, R>, job: JobWithMetadata<unknown>) {
	return Effect.flatMap(decodeStoredData(worker.queue, job.data), (payload) => worker.handler(payload, jobContext(job)));
}
