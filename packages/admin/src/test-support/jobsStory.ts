import { Deferred, Effect, Option, Redacted, Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { TestClock } from "effect/testing";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenAct } from "@shivaedev/test-story/server/adapters/screenAct.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { JobsPage } from "#jobs/Page.ts";
import type { Access } from "#test/Access.ts";
import { answered } from "#test/answers.ts";
import { asksClaude } from "#test/asksClaude.ts";
import { browserOf, joins, opensAddress, signsIn } from "#test/bookmark.ts";
import { HELD_MAIL, type JobsEngine, jobsEngine } from "#test/jobsEngine.ts";
import { Mail, Private, Sync } from "#test/jobsPages.ts";
import {
	idOf,
	JOB_LIST,
	nameOf,
	pageOf,
	rowOf,
	shownAlerts,
	shownDetail,
	shownFigures,
	shownPaging,
	shownQueues,
	shownRows,
} from "#test/jobsReadouts.ts";
import { openTeamPage } from "#test/openTeamPage.ts";
import { jobsPostgresLayer, testDatabase } from "#test/postgresLayer.ts";
import { ScheduledWorker } from "#test/ScheduledWorker.ts";
import type { Member } from "#test/team.ts";

const UNKNOWN_JOB = "00000000-0000-0000-0000-000000000001";
const PAGE = { limit: Schema.Number, queue: Schema.String };
// The page's own client drops what its schemas do not name, so this one keeps every answer as the server sent it.
const asSent = RpcGroup.make(
	Rpc.make("admin.jobs.failed", { payload: PAGE, success: Schema.Unknown }),
	Rpc.make("admin.jobs.deadLettered", { payload: PAGE, success: Schema.Unknown }),
	Rpc.make("admin.jobs.job", { payload: { id: Schema.String, queue: Schema.String }, success: Schema.Unknown }),
);

function named({ ids, names }: JobsEngine, id: string, name: string) {
	ids.set(name, id);
	names.set(id, name);
}

const opensJobs = Effect.fnUntraced(function* (engine: JobsEngine, person: Member) {
	engine.open.page = yield* openTeamPage(engine, person, "/admin/jobs");
});

const enqueues = Effect.fnUntraced(function* (engine: JobsEngine, id: number, secrets: Partial<typeof Mail.schema.Type> = {}) {
	named(engine, Option.getOrThrow(yield* Mail.enqueue({ ...secrets, id }).pipe(Effect.provideContext(engine.queues))), `mail ${id}`);
});

const namesDeadLetters = Effect.fnUntraced(function* (engine: JobsEngine) {
	const copies = yield* engine.inspection.deadLetteredJobs(Mail, { limit: 100 });
	for (const { id, sourceId } of copies.jobs) {
		named(engine, id, `the dead letter of ${nameOf(engine, Option.getOrThrow(sourceId))}`);
	}
});

export const jobsStory = storyKit({
	around: withIsolatedDatabase,
	clock: "test",
	create: () => jobsEngine,
	inspect: ({ deliveries, names, open }) => ({ deliveries, names: Object.fromEntries(names), page: open.page?.container.textContent }),
	layer: jobsPostgresLayer,
	name: "an app's jobs page",
	runIf: testDatabase,
	stages: ["jobs", "page"],
	verbs: (engine, story) => {
		function clicks(name: string, role = "button") {
			const { driver } = pageOf(engine);
			return Effect.andThen(driver.click({ name, role }), driver.settle());
		}
		engine.names.set(UNKNOWN_JOB, "an unknown job");
		const asks = Effect.fnUntraced(function* (person: Member, door: "retry" | "runScheduleNow", queue: string, id: string) {
			const rpc = yield* (yield* engine.visit(person)).rpc(JobsPage.contract);
			const ask = door === "retry" ? rpc["admin.jobs.retry"]({ id, queue }) : rpc["admin.jobs.runScheduleNow"]({ queue });
			return yield* answered(Effect.as(ask, "accepted"), (job) => nameOf(engine, job));
		}, Effect.scoped);
		return {
			alerts: () => Effect.sync(() => shownAlerts(pageOf(engine))),
			answersAsSent: Effect.fnUntraced(function* (queue: string, ...jobs: readonly string[]) {
				const rpc = yield* (yield* engine.visit("Ada")).rpc(asSent);
				const page = { limit: 10, queue };
				const lists = [yield* rpc["admin.jobs.failed"](page), yield* rpc["admin.jobs.deadLettered"](page)];
				const details = yield* Effect.forEach(jobs, (job) => rpc["admin.jobs.job"]({ id: idOf(engine, job), queue }));
				return JSON.stringify([...lists, ...details]);
			}, Effect.scoped),
			asksClaude: (person: Member) => {
				story.tell(`${person} asks Claude for the failed jobs`);
				return asksClaude(engine, person, "list_failed_jobs");
			},
			choosesQueue: (words: string) => Effect.andThen(pageOf(engine).driver.select("select", words), pageOf(engine).driver.settle()),
			clicks: (name: string) => clicks(name),
			deliveries: () => Effect.sync(() => engine.deliveries.map((id) => nameOf(engine, id))),
			detail: () => Effect.sync(() => shownDetail(engine)),
			figures: (section: "Jobs health" | "Queue counts") => Effect.sync(() => shownFigures(pageOf(engine), section)),
			follows: (link: string) => clicks(link, "link"),
			heldMailIsDelivered: () => {
				story.tell("the held mail is delivered");
				return Effect.andThen(Deferred.succeed(engine.heldMail.released, undefined), engine.testing.runUntilIdle());
			},
			jobs: () => Effect.sync(() => shownRows(engine).map(({ Job }) => Job)),
			networkDrops: () => {
				story.tell("the network drops the connection and holds the next one");
				return engine.network.drop;
			},
			networkReturns: () => {
				story.tell("the network lets the next connection through, and the page's first retry of two seconds is due");
				const { driver, reconnected, sync } = pageOf(engine);
				// The socket opens again in live time, and only then the page's retry on the story's clock can reach the server.
				return TestClock.testClockWith((clock) =>
					screenAct(reactAct, Effect.all([engine.network.restore, reconnected, clock.adjust("2 seconds"), sync], { discard: true })),
				).pipe(Effect.andThen(driver.settle()));
			},
			opensAddress: (name: string, path: string) => {
				story.tell(`${name} opens ${path}`);
				return opensAddress(engine, name, path);
			},
			opensJob: (name: string) => {
				const { driver } = pageOf(engine);
				const { opener, row } = rowOf(engine, name);
				return Effect.andThen(driver.within(row).click({ name: opener, role: "button" }), driver.settle());
			},
			opensList: (name: "Failed" | "Kept copies" | "Running") => {
				const { container, driver } = pageOf(engine);
				const hasTabs = container.querySelector("[role=tab]") !== null;
				return Effect.andThen(driver.click(hasTabs ? { name, role: "tab" } : { label: name }), driver.settle());
			},
			opensOverview: () => {
				story.tell("Ada opens the overview");
				return Effect.map(openTeamPage(engine, "Ada", "/admin"), (page) => {
					engine.open.page = page;
				});
			},
			page: () =>
				Effect.sync(() => {
					const { address, container } = pageOf(engine);
					const heading = container.querySelector("h1, output[aria-label='Admin title']")?.textContent;
					return `${heading} at ${address()}`;
				}),
			paging: () => Effect.sync(() => shownPaging(pageOf(engine))),
			pgBossStops: () => {
				story.tell("pg-boss stops");
				return engine.stopJobs;
			},
			queues: () => Effect.sync(() => shownQueues(pageOf(engine))),
			readsQueuesDirectly: Effect.fnUntraced(function* (name: string) {
				story.tell(`${name} sends the request that reads the queues`);
				const rpc = yield* browserOf(engine, name).rpc(JobsPage.contract);
				return yield* answered(Effect.map(rpc["admin.jobs.queues"](), (queues) => queues.length));
			}, Effect.scoped),
			refreshes: (section: "Jobs health" | "Job detail" | "Job list") => {
				const { driver } = pageOf(engine);
				const target = section === "Job list" ? JOB_LIST : `section[aria-label="${section}"]`;
				return Effect.andThen(driver.within(target).click({ name: "Refresh", role: "button" }), driver.settle());
			},
			refreshesOffline: () => pageOf(engine).driver.within(JOB_LIST).click({ name: "Refresh", role: "button" }),
			retriesDirectly: (queue: string, name: string, person: Member = "Ada") => {
				story.tell(`${person} sends the request that retries ${name} in ${queue}`);
				return asks(person, "retry", queue, engine.ids.get(name) ?? UNKNOWN_JOB);
			},
			rows: () => Effect.sync(() => shownRows(engine)),
			runsDirectly: (queue: string, person: Member = "Ada") => {
				story.tell(`${person} sends the request that runs ${queue} now`);
				return asks(person, "runScheduleNow", queue, "");
			},
			scheduledRuns: () => Effect.sync(() => engine.scheduledRuns.length),
			sendsMail: (id: number) => {
				story.tell(`mail ${id} is sent`);
				return enqueues(engine, id);
			},
			signsIn: (name: string) => {
				story.tell(`${name} signs in`);
				return signsIn(engine, name);
			},
			text: () => Effect.sync(() => pageOf(engine).container.textContent),
			workersFinish: () => {
				story.tell("the workers finish every job they can take");
				return engine.testing.runUntilIdle();
			},
		};
	},
});

export function jobsOpen(person: Member) {
	return jobsStory.trait("page", `${person} has the jobs page open`, (engine) => opensJobs(engine, person));
}

export function hasAccount(name: string, role: typeof Access.Role.Type) {
	return jobsStory.trait("jobs", `${name}, whose role is ${role}, is signed in`, (engine) => joins(engine, name, role));
}

export function sessionEnded(name: string, role: typeof Access.Role.Type) {
	return jobsStory.trait("jobs", `${name}, whose role is ${role}, was signed in until the session ended`, function* (engine) {
		const id = yield* joins(engine, name, role);
		yield* Effect.promise(() => engine.accounts.deleteUserSessions(id));
	});
}

export function mailFails(...ids: readonly number[]) {
	return jobsStory.trait("jobs", `${ids.map((id) => `mail ${id}`).join(", ")} failed a second apart and left dead letters`, function* (engine) {
		for (const id of ids) {
			yield* enqueues(engine, id);
			yield* Effect.flip(engine.testing.timePasses("1 second"));
		}
		yield* namesDeadLetters(engine);
	});
}

export const secretMailFails = jobsStory.trait("jobs", "mail 42 with a one-time link and token failed and left a dead letter", function* (engine) {
	yield* enqueues(engine, 42, { href: Redacted.make("https://example.com/one-time-link"), token: "one-time-token" });
	yield* Effect.flip(engine.testing.timePasses("1 second"));
	yield* namesDeadLetters(engine);
});

export const mailHeld = jobsStory.trait("jobs", `mail ${HELD_MAIL} is being delivered and does not finish`, function* (engine) {
	yield* enqueues(engine, HELD_MAIL);
	yield* Deferred.await(engine.heldMail.delivering);
});

export const privateWaits = jobsStory.trait("jobs", "a job waits in a queue that the page was not given", ({ queues }) =>
	Private.enqueue({ id: 9 }).pipe(Effect.provideContext(queues), Effect.orDie, Effect.asVoid),
);

export const syncUntaken = jobsStory.trait("jobs", "a sync has waited for 16 minutes, and no worker takes that queue", function* (engine) {
	named(engine, yield* engine.olderAppSends(Sync.name, { key: "sync 1" }), "sync 1");
	yield* engine.testing.timePasses("16 minutes");
});

export const nightlyRunFails = jobsStory.trait("jobs", "the nightly cleanup ran and failed", function* (engine) {
	yield* engine.testing.trigger(ScheduledWorker);
	yield* Effect.flip(engine.testing.timePasses("1 second"));
	const { jobs } = yield* engine.inspection.failedJobs(ScheduledWorker, { limit: 10 });
	for (const { id } of jobs) {
		named(engine, id, "last night's run");
	}
});

export const nightlyUnscheduled = jobsStory.trait("jobs", "pg-boss lost the schedule of the nightly cleanup", ({ onClient }) =>
	onClient((client) => client.unschedule(ScheduledWorker.name)),
);

function olderAppFails(name: string, what: string, output: object) {
	return jobsStory.trait("jobs", `an older version of the app sent ${name} and failed it with ${what}`, function* (engine) {
		named(engine, yield* engine.failsInOlderApp({ key: name }, output), name);
		yield* Effect.flip(engine.testing.timePasses("1 second"));
	});
}

export const unfitMailFails = jobsStory.trait(
	"jobs",
	"mail 13, sent before a deploy changed what a mail holds, failed and left a dead letter",
	function* (engine) {
		named(engine, yield* engine.olderAppSends(Mail.name, { password: "old-secret", recipient: "old-secret" }), "mail 13");
		yield* Effect.flip(engine.testing.timePasses("1 second"));
		yield* namesDeadLetters(engine);
	},
);

export const oldSyncFailures = [
	olderAppFails("sync 7", "its own failure", {
		"_tag": "LegacyRejected",
		"cause": { message: "cause-secret" },
		"message": "sync rejected: password=admin-job-secret",
		"stack": "stack-secret",
	}),
	olderAppFails("sync 8", "pg-boss's own timeout", { value: { message: "job timed out" } }),
	olderAppFails("sync 9", "a record that nobody can read", { value: { message: 42, note: "record-secret" } }),
];
