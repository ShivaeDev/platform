import { Effect, Option, Redacted, type Schema } from "effect";
import { redact } from "@shivaedev/errors/redact.ts";
import type { JobPayloadSchema } from "#server/definition.ts";
import type { JobPage } from "#server/health.ts";
import { decodeStoredData } from "#server/storedRows.ts";

interface StoredPayload {
	readonly data: Redacted.Redacted<unknown>;
}

interface DecodedQueue<TPayload> {
	readonly name: string;
	readonly schema: TPayload;
}

const decoded = Effect.fnUntraced(function* <TPayload extends JobPayloadSchema | typeof Schema.Null, TJob extends StoredPayload>(
	queue: DecodedQueue<TPayload>,
	job: TJob,
) {
	const { data: stored, ...details } = job;
	const data: unknown = redact(yield* decodeStoredData(queue, Redacted.value(stored)));
	return { ...details, data };
});

export function decodeJob<TPayload extends JobPayloadSchema | typeof Schema.Null>(queue: DecodedQueue<TPayload>) {
	return <TJob extends StoredPayload>(job: Option.Option<TJob>) => Effect.transposeOption(Option.map(job, (found) => decoded(queue, found)));
}

export function decodeJobs<TPayload extends JobPayloadSchema | typeof Schema.Null>(queue: DecodedQueue<TPayload>) {
	return <TJob extends StoredPayload>({ jobs, next }: JobPage<TJob>) =>
		Effect.map(
			Effect.forEach(jobs, (job) => decoded(queue, job)),
			(read) => ({ jobs: read, next }),
		);
}
