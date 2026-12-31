import { Context, Effect, Layer, Option, Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { Migrator } from "effect/sql";
import { TestClock } from "effect/testing";
import { Jobs as JobsModule } from "@shivaedev/admin/Jobs.ts";
import { JobsRow } from "@shivaedev/admin/jobs/Row.ts";
import { AppQueues } from "@shivaedev/admin/server/AppQueues.ts";
import { adminPages } from "@shivaedev/admin/server/adminPages.ts";
import { Detail } from "@shivaedev/admin/server/jobsReads.ts";
import { RegisteredQueues } from "@shivaedev/admin/server/RegisteredQueues.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { queueLayer } from "@shivaedev/jobs/server/queueLayer.ts";
import { pgBossSchema } from "@shivaedev/jobs/server/schema.ts";
import { pgBossLayer } from "@shivaedev/jobs/server/service.ts";
import { workerLayer } from "@shivaedev/jobs/server/workerLayer.ts";
import { makePgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { appHost } from "#appHost.ts";
import { rpcHandlers } from "#rpcHandlers.ts";
import { hostOptions } from "#test/app-host/story.ts";
import { Names, nameHandlers, takeName } from "#test/app-host/takenNames.ts";

const testDatabase = postgresTestUrl("PLATFORM_JOBS_TEST_DATABASE_URL");
const Mail = defineQueue({ name: "mail", queue: { retryLimit: 0 }, schema: Schema.Struct({ recipient: Schema.String }) });
const JobDetails = RpcGroup.make(Rpc.make("jobFailure", { error: JobsRow, success: Schema.Void }));
const registration = adminPages(JobsModule);

export const jobsRedaction = storyKit({
	...hostOptions(),
	around: withIsolatedDatabase,
	layer: makePostgresTestLayer({
		migrations: { components: [pgBossSchema()], loader: Migrator.fromRecord({}), lockTimeout: "5 seconds" },
		url: testDatabase.url,
	}),
	name: "Jobs beside application RPCs",
	runIf: testDatabase,
	verbs: (state, story) => ({
		...hostOptions().verbs(state, story),
		takeName: () => {
			story.tell("the native client asks the application beside the Jobs page for a name that is taken");
			return takeName(state.url);
		},
	}),
});

export const registeredJobs = jobsRedaction.trait(
	"configured",
	"the Jobs page and application share a host with a failed private job",
	function* (state) {
		const database = yield* PostgresTestDatabase;
		const sessions = { origin: () => true, provider: { get: () => Effect.succeed(Option.none()) } };
		const testing = makePgBossTesting({ clock: yield* TestClock.testClockWith(Effect.succeed) });
		const jobs = [Mail.handle(() => Effect.fail(new Error("private job failure detail")))];
		const services = workerLayer(jobs).pipe(
			Layer.provideMerge(queueLayer(jobs)),
			Layer.provideMerge(pgBossLayer({ connectionString: database.url })),
			Layer.provide(Layer.succeed(JobsClientFactory, testing.clientFactory)),
		);
		const context = yield* Layer.build(services);
		const id = Option.getOrThrow(yield* Mail.enqueue({ recipient: "private-recipient@example.test" }).pipe(Effect.provideContext(context)));
		yield* Effect.flip(testing.runUntilIdle());
		const handlers = Layer.mergeAll(
			registration.handlers,
			nameHandlers,
			rpcHandlers(JobDetails, {
				jobFailure: () =>
					Detail.run({ id, queue: Mail.name }).pipe(
						Effect.orDie,
						Effect.flatMap((job) => Effect.fail(Option.getOrThrow(job))),
					),
			}),
		).pipe(Layer.provide(RegisteredQueues.layer.pipe(Layer.provide(Layer.succeedContext(Context.add(context, AppQueues, [Mail]))))));
		state.build = () =>
			appHost({
				config: state.config,
				group: registration.group.merge(Names, JobDetails),
				handlers,
				services: Layer.empty,
				sessions: Layer.succeed(SessionPolicy, sessions),
			});
	},
);
