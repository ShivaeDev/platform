import type { JobWithMetadata } from "pg-boss";
import type { JobContext } from "#server/definition.ts";

export function jobContext(job: JobWithMetadata<unknown>): JobContext {
	return {
		expireInSeconds: job.expireInSeconds,
		id: job.id,
		name: job.name,
		retryCount: job.retryCount,
		signal: job.signal,
	};
}
