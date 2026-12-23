import { Cause, Data, Redacted } from "effect";
import { failureOutput } from "#server/failureOutput.ts";

export type PgBossOperation =
	| "activeJobs"
	| "counts"
	| "deadLetteredJobs"
	| "enqueue"
	| "failedJobs"
	| "getJob"
	| "health"
	| "install"
	| "inspect"
	| "register"
	| "retry"
	| "runScheduleNow"
	| "settle"
	| "start"
	| "stop";

export class PgBossNotFoundError extends Data.TaggedError("PgBossNotFoundError")<{
	readonly queue: string;
	readonly key: string;
}> {
	override get message(): string {
		return `Schedule ${this.queue} with key ${JSON.stringify(this.key)} does not exist`;
	}
}

export class PgBossError extends Data.TaggedError("PgBossError")<{
	readonly operation: PgBossOperation;
	readonly queue?: string | undefined;
	readonly original: Redacted.Redacted<unknown>;
}> {
	// Non-settlement originals can quote payloads or connection strings, so only their class and code are shown.
	override get message(): string {
		const target = this.queue === undefined ? "" : ` for queue ${this.queue}`;
		const original = Redacted.value(this.original);
		if (this.operation === "enqueue" && codeOf(original) === "PGBOSS_QUEUE_NOT_FOUND") {
			return `Queue ${this.queue} does not exist, so the job was not stored. Add ${this.queue} to the list of jobs in jobModule, or in the layer of its service.`;
		}
		const detail = this.operation === "settle" ? failureOutput(Cause.fail(original)) : undefined;
		return `pg-boss ${this.operation}${target} failed: ${detail === undefined ? originalKind(original) : `${detail._tag}: ${detail.message}`}`;
	}

	get isRetryable(): boolean {
		return false;
	}
}

function codeOf(original: unknown): unknown {
	return original instanceof Error ? Reflect.get(original, "code") : undefined;
}

function originalKind(original: unknown): string {
	if (!(original instanceof Error)) {
		return typeof original;
	}
	const code = codeOf(original);
	return typeof code === "string" ? `${original.constructor.name} ${code}` : original.constructor.name;
}

export class PgBossQueueOptionsError extends Data.TaggedError("PgBossQueueOptionsError")<{
	readonly queue: string;
	readonly options: readonly "policy"[];
}> {
	override get message(): string {
		return `Queue ${this.queue} cannot change options after creation: ${this.options.join(", ")}`;
	}
}

export class PgBossPayloadError extends Data.TaggedError("PgBossPayloadError")<{
	readonly direction: "decode" | "encode";
	readonly queue: string;
	readonly original: Redacted.Redacted<unknown>;
}> {
	override get message(): string {
		return this.direction === "decode"
			? `Stored data of queue ${this.queue} does not fit its Schema`
			: `The payload for queue ${this.queue} does not fit its Schema`;
	}

	get isRetryable(): boolean {
		return false;
	}
}

export function toPgBossError(operation: PgBossOperation, error: unknown, queue?: string): PgBossError {
	return new PgBossError({
		operation,
		original: Redacted.make(error),
		queue,
	});
}
