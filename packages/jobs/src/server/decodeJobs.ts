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

// A payload that no longer fits its queue is left out, because without its Schema nothing knows which of its fields are secret.
function decoded<TPayload extends JobPayloadSchema | typeof Schema.Null>(queue: DecodedQueue<TPayload>) {
	return <TJob extends StoredPayload>({ data: stored, ...details }: TJob) =>
		decodeStoredData(queue, Redacted.value(stored)).pipe(
			Effect.map((data): unknown => redact(data)),
			Effect.option,
			Effect.map((data) => ({ ...details, data })),
		);
}

export function decodeJob<TPayload extends JobPayloadSchema | typeof Schema.Null>(queue: DecodedQueue<TPayload>) {
	return <TJob extends StoredPayload>(job: Option.Option<TJob>) => Effect.transposeOption(Option.map(job, decoded(queue)));
}

export function decodeJobs<TPayload extends JobPayloadSchema | typeof Schema.Null>(queue: DecodedQueue<TPayload>) {
	return <TJob extends StoredPayload>({ jobs, next }: JobPage<TJob>) =>
		Effect.map(Effect.forEach(jobs, decoded(queue)), (read) => ({ jobs: read, next }));
}
