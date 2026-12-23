import { Context, Data, Deferred, Effect, Exit, Layer, Scope } from "effect";
import { TestClock } from "effect/testing";
import { PgBossInspection } from "@shivaedev/jobs/server/inspection/service.ts";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { makePgBoss, pgBossLayer } from "@shivaedev/jobs/server/service.ts";
import { makePgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { forwardingProxy } from "@shivaedev/test-story/server/forwardingProxy.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { pgBossQueues } from "#server/adapters/pgBossQueues.ts";
import { startHost } from "#test/AdminHost.ts";
import { appAuth } from "#test/appAuth.ts";
import { browserZone } from "#test/browserZone.ts";
import { Mail, Private, queues, Sync, Weekly } from "#test/jobsPages.ts";
import type { OpenPage } from "#test/openAdminPage.tsx";
import { ScheduledWorker } from "#test/ScheduledWorker.ts";
import type { Member } from "#test/team.ts";

class WorkerRejected extends Data.TaggedError("WorkerRejected")<{ readonly id: number }> {
	override get message() {
		return `the worker rejected ${this.id}: password=admin-job-secret`;
	}
}

const Jobs = makePgBoss("test/AdminJobs");
export const HELD_MAIL = 99;
export const BROWSER_ZONE = "Asia/Tokyo";

export const jobsEngine = Effect.gen(function* () {
	const database = yield* PostgresTestDatabase;
	const workers = yield* Scope.fork(yield* Scope.Scope);
	const testing = makePgBossTesting({ clock: yield* TestClock.testClockWith(Effect.succeed) });
	const boss: { client?: ReturnType<typeof testing.clientFactory> } = {};
	const deliveries: string[] = [];
	const heldMail = { delivering: yield* Deferred.make<void>(), released: yield* Deferred.make<void>() };
	const scheduledRuns: string[] = [];
	function acceptsSecondDelivery(id: number, job: string) {
		return Effect.suspend(() => {
			const repeated = deliveries.includes(job);
			deliveries.push(job);
			return repeated ? Effect.succeed({ sent: id }) : Effect.fail(new WorkerRejected({ id }));
		});
	}
	const holdDelivery = Deferred.succeed(heldMail.delivering, undefined).pipe(Effect.andThen(Deferred.await(heldMail.released)));
	const cleansUp = Effect.sync(() => scheduledRuns.push("nightly cleanup")).pipe(Effect.andThen(Effect.fail(new WorkerRejected({ id: 0 }))));
	const context = yield* Layer.build(
		Layer.merge(
			PgBossInspection.layer,
			Jobs.layer({
				jobs: [
					Mail.handle(({ id }, job) => (id === HELD_MAIL ? holdDelivery : acceptsSecondDelivery(id, job.id))),
					Sync,
					Private,
					ScheduledWorker.run(cleansUp),
					Weekly.run(Effect.void),
				],
			}),
		).pipe(
			Layer.provideMerge(pgBossLayer({ connectionString: database.url })),
			Layer.provide(
				Layer.succeed(JobsClientFactory, (options) => {
					boss.client = testing.clientFactory(options);
					return boss.client;
				}),
			),
		),
	).pipe(Effect.provideService(Scope.Scope, workers));
	// Finalizers run in reverse, so this releases a held delivery before the jobs Layer drains its workers.
	yield* Effect.addFinalizer(() => Deferred.succeed(heldMail.released, undefined));
	const jobs = Context.get(context, Jobs);
	const host = yield* startHost(appAuth, pgBossQueues(Jobs, ...queues).pipe(Layer.provide(Layer.succeedContext(context))));
	const proxy = yield* forwardingProxy(host.url);
	yield* browserZone(BROWSER_ZONE);
	const freshBrowser = httpVisitor(proxy.url, { baseUrl: host.url });
	const visit = Effect.fnUntraced(function* (person: Member) {
		const browser = yield* freshBrowser;
		yield* browser.seedCookies(host.team[person].cookies);
		return browser;
	});
	const onClient = Effect.fnUntraced(function* (request: (client: ReturnType<typeof testing.clientFactory>) => Promise<unknown>) {
		const { client } = boss;
		if (client === undefined) {
			return yield* Effect.die(new Error("The jobs client has not started"));
		}
		yield* Effect.promise(() => request(client));
	});
	function olderAppSends(queue: string, data: object) {
		return Effect.promise(async () => {
			const id = await boss.client?.send(queue, data, { retryLimit: 0 });
			if (typeof id !== "string") {
				throw new Error(`The jobs client sent nothing to ${queue}`);
			}
			return id;
		});
	}
	const open: { page?: OpenPage } = {};
	return {
		accounts: host.accounts,
		browsers: new Map<string, Effect.Success<typeof freshBrowser>>(),
		deliveries,
		failsInOlderApp: Effect.fnUntraced(function* (data: object, output: object) {
			const id = yield* olderAppSends(Sync.name, data);
			yield* Effect.promise(async () => boss.client?.fail?.(Sync.name, id, output));
			return id;
		}),
		freshBrowser,
		heldMail,
		ids: new Map<string, string>(),
		inspection: Context.get(context, PgBossInspection),
		jobs,
		names: new Map<string, string>(),
		network: {
			drop: Effect.sync(() => {
				void proxy.disconnect();
				proxy.hold();
			}),
			restore: Effect.sync(proxy.online),
		},
		olderAppSends,
		onClient,
		open,
		scheduledRuns,
		stopJobs: Scope.close(workers, Exit.void),
		team: host.team,
		testing,
		visit,
	};
});

export type JobsEngine = Effect.Success<typeof jobsEngine>;
