import { Context, Data, Deferred, Effect, Layer } from "effect";
import { TestClock } from "effect/testing";
import { PgBossInspection } from "@shivaedev/jobs/server/inspection/service.ts";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { queueLayer } from "@shivaedev/jobs/server/queueLayer.ts";
import { workerLayer } from "@shivaedev/jobs/server/workerLayer.ts";
import { makePgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import { forwardingProxy } from "@shivaedev/test-story/server/forwardingProxy.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { startHost } from "#test/AdminHost.ts";
import { appAuth } from "#test/appAuth.ts";
import { browserZone } from "#test/browserZone.ts";
import { Mail, Private, Sync, Weekly } from "#test/jobsPages.ts";
import type { OpenPage } from "#test/openAdminPage.tsx";
import { ScheduledWorker } from "#test/ScheduledWorker.ts";
import type { Member } from "#test/team.ts";

class WorkerRejected extends Data.TaggedError("WorkerRejected")<{ readonly id: number }> {
	override get message() {
		return `the worker rejected ${this.id}: password=admin-job-secret`;
	}
}

export const MISSING_TABLE = 'relation "drafts" does not exist';
export const HELD_MAIL = 99;
export const BROWSER_ZONE = "Asia/Tokyo";

export const jobsEngine = Effect.gen(function* () {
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
	const cleansUp = Effect.sync(() => scheduledRuns.push("nightly cleanup")).pipe(
		Effect.andThen(Effect.fail(new Error("Query failed", { cause: new Error(MISSING_TABLE) }))),
	);
	const clientFactory = Layer.succeed(JobsClientFactory, (options) => {
		boss.client = testing.clientFactory(options);
		return boss.client;
	});
	const mail = Mail.handle(({ id }, job) => (id === HELD_MAIL ? holdDelivery : acceptsSecondDelivery(id, job.id)));
	const untaken = Sync.handle(() => Effect.void);
	const cleanup = ScheduledWorker.run(cleansUp);
	const host = yield* startHost(appAuth, { registrations: [mail, untaken, cleanup], replacements: clientFactory });
	const worked = [mail, cleanup, Weekly.run(Effect.void)];
	const context = yield* Layer.build(
		workerLayer(worked).pipe(
			Layer.provideMerge(Layer.merge(PgBossInspection.layer, queueLayer([...worked, untaken, Private.handle(() => Effect.void)]))),
			Layer.provide(Layer.succeedContext(host.context)),
		),
	);
	// Finalizers run in reverse, so this releases a held delivery before the jobs Layer drains its workers.
	yield* Effect.addFinalizer(() => Deferred.succeed(heldMail.released, undefined));
	const proxy = yield* forwardingProxy(host.url);
	yield* browserZone(BROWSER_ZONE);
	const freshBrowser = httpVisitor(proxy.url, { baseUrl: host.url });
	const onClient = Effect.fnUntraced(function* (request: (client: ReturnType<typeof testing.clientFactory>) => Promise<unknown>) {
		const { client } = boss;
		if (client === undefined) {
			return yield* Effect.die(new Error("The jobs client has not started"));
		}
		yield* Effect.promise(() => request(client));
	});
	function olderAppSends(queue: string, data: object) {
		return Effect.promise(async () => {
			const id = await boss.client?.send(queue, data);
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
		context: host.context,
		deliveries,
		failsInOlderApp: Effect.fnUntraced(function* (data: object, output: object) {
			const id = yield* olderAppSends(Sync.name, data);
			yield* Effect.promise(async () => boss.client?.fail(Sync.name, id, output));
			return id;
		}),
		freshBrowser,
		heldMail,
		ids: new Map<string, string>(),
		inspection: Context.get(context, PgBossInspection),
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
		queues: Context.pick(Mail, Private)(context),
		scheduledRuns,
		stopJobs: onClient((client) => client.stop()),
		team: host.team,
		testing,
		visit: (person: Member) => host.visit(person, freshBrowser),
	};
});

export type JobsEngine = Effect.Success<typeof jobsEngine>;
