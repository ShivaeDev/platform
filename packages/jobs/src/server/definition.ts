import { type Context, type DateTime, Effect, type Option, Schema } from "effect";
import type { JobWithMetadata } from "pg-boss";
import type { QueueDisplay, SubjectColumn } from "#display.ts";
import { retry } from "#server/adapters/retry.ts";
import { clientKey } from "#server/clientKey.ts";
import type { EnqueueOptions, QueueEnqueueOptions } from "#server/enqueueOptions.ts";
import { enqueuePayload } from "#server/enqueuePayload.ts";
import type { PgBossError, PgBossNotFoundError, PgBossPayloadError } from "#server/error.ts";
import type { JobsConnection } from "#server/JobsConnection.ts";
import type { QueueOptions, QueuePolicy } from "#server/queueOptions.ts";
import type { ScheduleOptions } from "#server/ScheduleOptions.ts";
import { decodeStoredData } from "#server/storedRows.ts";
import type { WorkerOptions } from "#server/WorkerOptions.ts";

export class RetryAt extends Schema.TaggedError<RetryAt>()("RetryAt", {
	at: Schema.DateTimeUtc,
	reason: Schema.String,
}) {}

export interface JobPayloadSchema extends Schema.Top {
	readonly Encoded: object;
	readonly Type: object;
}

export interface JobContext {
	readonly expireInSeconds: number;
	readonly id: string;
	readonly name: string;
	readonly retryCount: number;
}

export type QueueIdentity = readonly string[] | undefined;

export interface JobQueue<TPayload extends JobPayloadSchema = JobPayloadSchema> extends QueueDisplay {
	readonly idParts: QueueIdentity;
	readonly keyParts: QueueIdentity;
	readonly queueOptions: QueueOptions;
	readonly schema: TPayload;
	readonly workerOptions: WorkerOptions;
}

export type QueueKey<TName extends string> = `queue ${TName}`;
export type ScheduleKey<TName extends string> = `schedule ${TName}`;

// A queue is the service its jobs are stored with, so code that enqueues compiles only in an app that lists the queue's worker.
export interface QueueDefinition<
	TName extends string = string,
	TPayload extends JobPayloadSchema = JobPayloadSchema,
	TId extends QueueIdentity = QueueIdentity,
> extends JobQueue<TPayload>,
		Context.Key<QueueKey<TName>, JobsConnection> {
	readonly enqueue: (
		payload: TPayload["Type"],
		options?: QueueEnqueueOptions<TId>,
	) => Effect.Effect<Option.Option<string>, PgBossError | PgBossPayloadError, QueueKey<TName> | TPayload["EncodingServices"]>;
	readonly handle: <E, R>(
		handler: (payload: TPayload["Type"], job: JobContext) => Effect.Effect<unknown, E, R>,
	) => JobRegistration<R | TPayload["DecodingServices"], JobQueue<TPayload>, QueueKey<TName>>;
	readonly name: TName;
	readonly retry: (id: string) => Effect.Effect<void, PgBossError, QueueKey<TName>>;
}

export interface JobSchedule extends QueueDisplay {
	readonly cron: string;
	readonly queueOptions: QueueOptions;
	readonly scheduleOptions: ScheduleOptions;
	readonly workerOptions: WorkerOptions;
}

export interface ScheduleDefinition<TName extends string = string> extends JobSchedule, Context.Key<ScheduleKey<TName>, JobsConnection> {
	readonly name: TName;
	readonly run: <E, R>(effect: Effect.Effect<unknown, E, R>) => JobRegistration<R, JobSchedule, ScheduleKey<TName>>;
	readonly runNow: Effect.Effect<Option.Option<string>, PgBossError | PgBossNotFoundError, ScheduleKey<TName>>;
}

export interface JobRegistration<
	TRequirements = unknown,
	TQueue extends JobQueue | JobSchedule = JobQueue | JobSchedule,
	TKey extends string = string,
> {
	readonly queue: TQueue & Context.Key<TKey, JobsConnection>;
	readonly run: (job: JobWithMetadata<unknown>) => Effect.Effect<unknown, unknown, TRequirements>;
}

export type RegisteredQueues<TRegistration extends JobRegistration> = Context.Service.Identifier<TRegistration["queue"]>;

export type RegistrationRequirements<TRegistration extends JobRegistration> = Effect.Services<ReturnType<TRegistration["run"]>>;

type PayloadPart = string | number | boolean | null | DateTime.DateTime;

export type PayloadParts<TPayload extends JobPayloadSchema> = readonly {
	[TField in Extract<keyof TPayload["Type"], string>]: TPayload["Type"][TField] extends PayloadPart ? TField : never;
}[Extract<keyof TPayload["Type"], string>][];

type KeyedPolicy = Exclude<QueuePolicy, "standard">;

export type DefineQueueOptions<TName extends string, TPayload extends JobPayloadSchema> = {
	readonly id?: PayloadParts<NoInfer<TPayload>>;
	readonly name: TName;
	readonly schema: TPayload;
	readonly subject?: readonly SubjectColumn<NoInfer<TPayload>>[];
	readonly worker?: WorkerOptions;
} & (
	| { readonly key: PayloadParts<NoInfer<TPayload>>; readonly queue: QueueOptions & { readonly policy: KeyedPolicy } }
	// A key counts only for these policies, and a keyless singleton queue would run one job at a time queue-wide.
	| { readonly key?: never; readonly queue?: QueueOptions & { readonly policy?: Exclude<QueuePolicy, "singleton"> } }
);

export function defineQueue<
	const TName extends string,
	const TPayload extends JobPayloadSchema,
	const TId extends readonly string[] | undefined = undefined,
>(options: DefineQueueOptions<TName, TPayload> & { readonly id?: TId }): QueueDefinition<TName, TPayload, TId>;
export function defineQueue<const TName extends string, const TPayload extends JobPayloadSchema>(
	options: DefineQueueOptions<TName, TPayload>,
): QueueDefinition<TName, TPayload> {
	const { key, onClient } = clientKey(`queue ${options.name}`);
	const queue = Object.assign(key, {
		idParts: options.id,
		keyParts: options.key,
		...(options.subject === undefined ? {} : { subject: options.subject }),
		name: options.name,
		queueOptions: { ...options.queue },
		schema: options.schema,
		workerOptions: { ...options.worker },
	});
	return Object.assign(queue, {
		enqueue: (payload: TPayload["Type"], enqueueOptions?: EnqueueOptions) => onClient(enqueuePayload(queue, payload, enqueueOptions)),
		handle: <E, R>(handler: (payload: TPayload["Type"], job: JobContext) => Effect.Effect<unknown, E, R>) => ({
			queue,
			run: (job: JobWithMetadata<unknown>) =>
				Effect.flatMap(decodeStoredData(queue, job.data), (payload) =>
					handler(payload, {
						expireInSeconds: job.expireInSeconds,
						id: job.id,
						name: job.name,
						retryCount: job.retryCount,
					}),
				),
		}),
		retry: (id: string) => onClient(retry(queue, id)),
	});
}
