import { type Context, Deferred, Duration, Effect, Exit, type Fiber, Layer, Redacted, Schema, Scope } from "effect";
import { HttpServer } from "effect/http";
import type { PgBossClient } from "@shivaedev/jobs/server/adapters/client.ts";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { queueLayer } from "@shivaedev/jobs/server/queueLayer.ts";
import { pgBossSchema } from "@shivaedev/jobs/server/schema.ts";
import { pgBossLayer } from "@shivaedev/jobs/server/service.ts";
import { workerLayer } from "@shivaedev/jobs/server/workerLayer.ts";
import { hostTime } from "@shivaedev/test-kits/host/time.ts";
import { type LogRecorder, logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { appDatabase } from "#appDatabase.ts";
import { appHost } from "#appHost.ts";
import { migrationLoader } from "#test/app-host/migrationLoader.ts";
import { Ping, pingHandlers } from "#test/app-host/ping.ts";
import type { disconnectProxy } from "#test/disconnectProxy.ts";

export const Work = defineQueue({ name: "host.work", schema: Schema.Struct({ id: Schema.String }) });
export const RELEASE_CHECK = Duration.minutes(1);

export interface Job {
	readonly finished: Deferred.Deferred<string>;
	readonly gate?: Deferred.Deferred<void>;
	readonly started: Deferred.Deferred<string>;
}

export interface RunningHost {
	readonly client: () => PgBossClient | undefined;
	readonly context: Context.Context<Layer.Success<ReturnType<typeof hostLayer>>>;
	disposal?: Fiber.Fiber<void>;
	readonly drains: Deferred.Deferred<void>;
	readonly logs: LogRecorder;
	releaseCheck?: Fiber.Fiber<void, unknown>;
	readonly scope: Scope.Closeable;
	readonly time: Effect.Success<ReturnType<typeof hostTime>>;
	readonly url: string;
}

export interface State {
	readonly database: Effect.Success<ReturnType<typeof disconnectProxy>>;
	readonly hosts: Map<string, RunningHost>;
	readonly jobs: Map<string, Job>;
	readonly lifecycle: string[];
}

export interface HostOptions {
	readonly checksEvery?: Duration.Input;
	readonly mode?: "check" | "migrate";
	readonly runsJobs?: boolean;
}

function hostLayer(state: State, release: string, options: HostOptions, onClient: (client: PgBossClient) => void, drains: Deferred.Deferred<void>) {
	const handler = Work.handle(({ id }) =>
		Effect.gen(function* () {
			const job = jobOf(state, id);
			yield* Deferred.succeed(job.started, `the ${release} host`);
			if (job.gate !== undefined) {
				yield* Deferred.await(job.gate);
			}
			state.lifecycle.push(`${id} finished`);
			yield* Deferred.succeed(job.finished, `the ${release} host`);
		}),
	);
	const client = Layer.unwrap(
		Effect.gen(function* () {
			const factory = yield* JobsClientFactory;
			return pgBossLayer({ connectionString: Redacted.make(state.database.url) }).pipe(
				Layer.provide(
					Layer.succeed(JobsClientFactory, (settings) => {
						const created = factory(settings);
						onClient(observeDrains(created, drains));
						return created;
					}),
				),
			);
		}),
	);
	return appHost({
		config: { port: 0 },
		group: Ping,
		handlers: pingHandlers,
		policy: "loopback",
		services: (options.runsJobs === false ? Layer.empty : workerLayer([handler])).pipe(
			Layer.provideMerge(queueLayer([handler])),
			Layer.provide(client),
			Layer.provideMerge(
				appDatabase({
					config: { databaseUrl: Redacted.make(state.database.url) },
					migrations: {
						components: [pgBossSchema()],
						loader: migrationLoader("host_items"),
						mode: options.mode ?? "migrate",
						pollInterval: options.checksEvery ?? RELEASE_CHECK,
						release,
					},
					postgresSettings: {},
				}),
			),
		),
	});
}

// Wraps the client's own offWork, as the jobs package's stop observers do, so a story sees a drain begin.
function observeDrains(client: PgBossClient, drains: Deferred.Deferred<void>) {
	const offWork = client.offWork.bind(client);
	Object.defineProperty(client, "offWork", {
		configurable: true,
		value: (...args: Parameters<PgBossClient["offWork"]>) => {
			Deferred.doneUnsafe(drains, Exit.void);
			return offWork(...args);
		},
	});
	return client;
}

export function jobOf(state: State, id: string) {
	const job = state.jobs.get(id);
	if (job === undefined) {
		throw new Error(`No story job named ${id}`);
	}
	return job;
}

export const startHost = Effect.fnUntraced(function* (state: State, release: string, options: HostOptions) {
	const scope = yield* Scope.fork(yield* Scope.Scope);
	const logs = yield* logRecorder;
	const drains = yield* Deferred.make<void>();
	const time = yield* hostTime();
	let client: PgBossClient | undefined;
	const context = yield* Layer.buildWithScope(
		hostLayer(
			state,
			release,
			options,
			(created) => {
				client = created;
			},
			drains,
		).pipe(Layer.provide([time.layer, logs.layer])),
		scope,
	);
	const server = yield* HttpServer.HttpServer.pipe(Effect.provideContext(context));
	const host: RunningHost = { client: () => client, context, drains, logs, scope, time, url: HttpServer.formatAddress(server.address) };
	state.hosts.set(release, host);
});
