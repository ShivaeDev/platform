import { type Config, Context, type Effect, Layer, type Option, type Redacted, type Schema } from "effect";
import { acquireClient } from "#server/acquireClient.ts";
import { clientEngine } from "#server/adapters/clientEngine.ts";
import { pgBossDefinitionLayer } from "#server/adapters/pgBossDefinitionLayer.ts";
import type { ClientOptions, StopOptions } from "#server/clientOptions.ts";
import type { JobPayloadSchema, JobRegistration, QueueDefinition, RegistrationRequirements, ScheduleDefinition } from "#server/definition.ts";
import type { QueueEnqueueOptions } from "#server/enqueueOptions.ts";
import type { PgBossError, PgBossNotFoundError, PgBossPayloadError, PgBossQueueNamesError, PgBossQueueOptionsError } from "#server/error.ts";
import { ClientEngine } from "#server/lifecycle.ts";
import { PgBoss } from "#server/PgBoss.ts";

export interface PgBossService {
	readonly deleteQueue: (queue: Pick<QueueDefinition, "name">) => Effect.Effect<void, PgBossError | PgBossNotFoundError>;
	readonly enqueue: <const TName extends string, const TPayload extends JobPayloadSchema, const TQueue extends QueueDefinition<TName, TPayload>>(
		queue: QueueDefinition<TName, TPayload> & TQueue,
		payload: NoInfer<Schema.Schema.Type<TPayload>>,
		options?: NoInfer<QueueEnqueueOptions<TQueue>>,
	) => Effect.Effect<Option.Option<string>, PgBossError | PgBossPayloadError, TPayload["EncodingServices"]>;
	readonly refreshQueueStats: (queue?: Pick<QueueDefinition, "name">) => Effect.Effect<void, PgBossError>;
	readonly retry: (queue: Pick<QueueDefinition, "name">, id: string) => Effect.Effect<void, PgBossError>;
	readonly runScheduleNow: (
		schedule: Pick<ScheduleDefinition, "name" | "scheduleOptions">,
	) => Effect.Effect<Option.Option<string>, PgBossError | PgBossNotFoundError>;
	readonly unschedule: (schedule: Pick<ScheduleDefinition, "name" | "scheduleOptions">) => Effect.Effect<void, PgBossError | PgBossNotFoundError>;
}

export interface PgBossOptions extends Pick<ClientOptions, "max" | "migrate" | "schema"> {
	readonly connectionString?: Redacted.Redacted<string> | undefined;
	readonly stop?: StopOptions;
}

export interface PgBossLayerOptions<TRegistrations extends readonly JobRegistration[]> {
	readonly jobs: TRegistrations;
	readonly retired?: readonly string[];
}

export interface PgBossDefinition<TIdentifier extends string = string> extends Context.Service<TIdentifier, PgBossService> {
	readonly layer: <const TRegistrations extends readonly JobRegistration[]>(
		options: PgBossLayerOptions<TRegistrations>,
	) => Layer.Layer<
		TIdentifier,
		PgBossError | PgBossQueueNamesError | PgBossQueueOptionsError,
		PgBoss | Exclude<RegistrationRequirements<TRegistrations>, TIdentifier>
	>;
}

export function pgBossLayer(options: PgBossOptions): Layer.Layer<PgBoss, PgBossError | Config.ConfigError> {
	return Layer.effect(PgBoss, acquireClient(options)).pipe(Layer.provide(Layer.succeed(ClientEngine, clientEngine)));
}

export function makePgBoss<const TIdentifier extends string>(identifier: TIdentifier, queueNames?: readonly string[]): PgBossDefinition<TIdentifier> {
	const Service = Context.Service<TIdentifier, PgBossService>(identifier);
	function layer<const TRegistrations extends readonly JobRegistration[]>(options: PgBossLayerOptions<TRegistrations>) {
		return pgBossDefinitionLayer(Service, options, queueNames);
	}
	return Object.assign(Service, { layer });
}
