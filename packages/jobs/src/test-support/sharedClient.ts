import { Context, Effect, Exit, Layer, Logger, Queue, Schema, Scope } from "effect";
import { TestClock } from "effect/testing";
import { makePgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { PgBossClient } from "#server/adapters/client.ts";
import { defineQueue } from "#server/definition.ts";
import { JobsClientFactory } from "#server/JobsClientFactory.ts";
import { makePgBoss, pgBossLayer } from "#server/service.ts";
import { postgresConfigured, postgresLayer } from "#test/postgres/layer.ts";

const Registration = makePgBoss("@test/SharedRegistration");
const Worker = makePgBoss("@test/SharedWorker");
const Producer = makePgBoss("@test/SharedProducer");
const Notifier = makePgBoss("@test/SharedNotifier");
const Work = defineQueue({ name: "shared-client", schema: Schema.Struct({ message: Schema.String }) });
const Note = defineQueue({ name: "shared-client-note", schema: Schema.Struct({}) });

export const sharedClient = storyKit({
	around: withIsolatedDatabase,
	clock: "test",
	*create() {
		const database = yield* PostgresTestDatabase;
		const delivered = yield* Queue.unbounded<string>();
		const scope = yield* Scope.fork(yield* Scope.Scope);
		const testing = makePgBossTesting({ clock: yield* TestClock.testClockWith(Effect.succeed) });
		const lifecycle = { created: 0, stopped: 0 };
		const logs: unknown[] = [];
		const app = pgBossLayer({ connectionString: database.url, max: 2 });
		const services = Layer.mergeAll(
			Registration.layer({ jobs: [Work] }),
			Worker.layer({ jobs: [Work.handle(({ message }) => Queue.offer(delivered, message))] }),
			Producer.layer({ jobs: [Work] }),
			Notifier.layer({ jobs: [Note.handle(() => Effect.void)] }),
		).pipe(
			Layer.provide(app),
			Layer.provide(
				Layer.succeed(JobsClientFactory, (options) => {
					lifecycle.created += 1;
					const client = testing.clientFactory(options);
					const stop: PgBossClient["stop"] = async (settings) => {
						await client.stop(settings);
						lifecycle.stopped += 1;
					};
					return new Proxy(client, { get: (target, property) => (property === "stop" ? stop : Reflect.get(target, property)) });
				}),
			),
		);
		const logger = Logger.layer([Logger.make(({ message }) => logs.push(Array.isArray(message) && message.length === 1 ? message[0] : message))]);
		const context = yield* Layer.buildWithScope(services, scope).pipe(Effect.provide(logger));
		return { delivered, lifecycle, logs, producer: Context.get(context, Producer), registration: Context.get(context, Registration), scope, testing };
	},
	inspect: ({ lifecycle }) => lifecycle,
	layer: postgresLayer,
	name: "one app pg-boss client",
	runIf: postgresConfigured,
	stages: [],
	verbs: (engine, story) => ({
		close: () => {
			story.tell("the application closes its jobs Layer");
			return engine.testing.waitForIdle.pipe(Effect.andThen(Scope.close(engine.scope, Exit.void)));
		},
		deliveredMessage: () => Queue.take(engine.delivered),
		lifecycle: () => Effect.sync(() => ({ ...engine.lifecycle })),
		logged: () => Effect.sync(() => [...engine.logs]),
		publish: (message: string) => {
			story.tell(`the producer publishes ${message}`);
			return engine.producer.enqueue(Work, { message }).pipe(Effect.tap(() => engine.testing.waitForIdle));
		},
		registeredQueues: () => Effect.map(engine.registration.health(), (health) => health.jobs.map(({ name }) => name)),
	}),
});
