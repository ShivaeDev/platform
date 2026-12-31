import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { deletedOutside, enqueued, failedByAnOlderWriter, holds, installed, running, storedTogether, waiting } from "#test/postgres/traits.ts";
import { worker, workerBy } from "#test/workers.ts";

const Numbered = Schema.Struct({ id: Schema.Number });
const Active = defineQueue({
	name: "active-reports",
	queue: { expireInSeconds: 45, retryBackoff: false, retryDelay: 0, retryLimit: 1 },
	schema: Numbered,
	worker: { localConcurrency: 2 },
});

database.it(
	"active jobs page oldest start first, each with its attempt, its deadline and the time left on PostgreSQL's clock",
	[
		running("app", [workerBy(Active, ({ id }) => ({ waitsFor: `report ${id}` }))]),
		enqueued(Active, { id: 2 }, { as: "report 2", startAfter: 5 }),
		enqueued(Active, { id: 1 }, { as: "report 1" }),
		waiting("report 1", "report 1 is running"),
	],
	function* ({ activeListed, activePages, pgBossClockPasses, untilWaiting }) {
		yield* pgBossClockPasses("5 seconds");
		yield* untilWaiting("report 2");
		yield* pgBossClockPasses("10 seconds");

		const listed = { attempt: 1, deadline: "45s after its start", queue: "active-reports" };
		yield* outcomes([
			[
				"active jobs",
				() => activeListed("app", Active),
				{
					jobs: [
						{ ...listed, job: "report 1", timeLeft: "35s" },
						{ ...listed, job: "report 2", timeLeft: "40s" },
					],
					next: "no further page",
				},
			],
			["pages of one", () => activePages("app", Active, 1), [["report 1"], ["report 2"]]],
		]);
	},
);

const Paged = defineQueue({ name: "paged", queue: { retryLimit: 0 }, schema: Numbered });
const together = [1, 3, 2, 5, 4];

database.it(
	"failed jobs and dead letters page without skipping or repeating one, also when created together or while more fail",
	[
		storedTogether(
			Paged,
			together.map((id) => ({ as: `job ${id}`, data: { id }, deadLetter: "paged-dlq", id: `00000000-0000-4000-8000-00000000000${id}` })),
		),
		running("app", [worker(Paged, { fails: "Rejected" })]),
	],
	function* ({ enqueue, firstPage, listedNames, remainingPages, untilDeadLettered, untilJob }) {
		yield* untilDeadLettered(Paged, together.length);
		expect(yield* firstPage("app", "failed", Paged, 2)).toStrictEqual(["job 5", "job 4"]);
		yield* enqueue("app", Paged, { id: 6 }, { as: "job 6" });
		yield* untilJob("job 6", "failed");

		yield* outcomes([
			["failed jobs from the start", () => listedNames("app", "failed", Paged), ["job 6", "job 5", "job 4", "job 3", "job 2", "job 1"]],
			["remaining pages", () => remainingPages(), [["job 3", "job 2"], ["job 1"]]],
		]);

		const [newest, ...copies] = [yield* firstPage("app", "dead-lettered", Paged, 1), ...(yield* remainingPages())].flat();
		expect([newest, ...copies.sort((left, right) => left.localeCompare(right))]).toStrictEqual([
			"copy of job 6",
			...[1, 2, 3, 4, 5].map((id) => `copy of job ${id}`),
		]);
	},
);

const Stored = defineQueue({ name: "stored", queue: { retryLimit: 0 }, schema: Schema.Struct({}) });
const Renamed = defineQueue({ name: "stored", schema: Schema.Struct({ title: Schema.String }) });
const diagnostics = { cause: { message: "cause-secret" }, stack: "stack-secret" };

database.it(
	"a failure an older version stored reads as its tag and message without its secrets, one that nobody can read says so, and a job whose payload its queue has outgrown is listed without it",
	[
		running("app", [Stored]),
		enqueued(Stored, {}, { as: "rejected job" }),
		failedByAnOlderWriter("rejected job", { ...diagnostics, _tag: "LegacyRejected", message: "rejected: password=stored-secret" }),
		enqueued(Stored, {}, { as: "timed-out job" }),
		failedByAnOlderWriter("timed-out job", { value: { ...diagnostics, message: "job timed out" } }),
	],
	function* ({ deadLetterSourceOutput, enqueue, failsAsAnOlderWriter, jobOutput, listed, listedOutputs, listedSourceOutputs }) {
		const rejected = { _tag: "LegacyRejected", message: "rejected: password=<redacted>" };
		const timedOut = { _tag: "Error", message: "job timed out" };
		yield* outcomes([
			["dead letter", () => deadLetterSourceOutput("rejected job"), rejected],
			["job", () => jobOutput("rejected job"), rejected],
			["listed dead letters", () => listedSourceOutputs("app", Stored), [timedOut, rejected]],
			["listed failures", () => listedOutputs("app", "failed", Stored), [timedOut, rejected]],
		]);

		yield* enqueue("app", Renamed, { title: "Monday" }, { as: "titled job" });
		yield* failsAsAnOlderWriter("titled job", timedOut);
		expect(yield* listed("app", "failed", Renamed)).toMatchObject({
			jobs: [
				{ data: { title: "Monday" }, job: "titled job" },
				{ data: "does not fit the queue", error: "Error: job timed out", job: "timed-out job" },
				{ data: "does not fit the queue", job: "rejected job" },
			],
		});

		yield* enqueue("app", Stored, {}, { as: "garbled job" });
		yield* failsAsAnOlderWriter("garbled job", { value: { message: 42 } });
		const unreadable = { _tag: "UnreadableFailure", message: "The stored failure could not be read." };
		yield* outcomes([
			["garbled job", () => jobOutput("garbled job"), unreadable],
			["its dead letter", () => deadLetterSourceOutput("garbled job"), unreadable],
			["listed failures with it", () => listedOutputs("app", "failed", Stored), [unreadable, timedOut, timedOut, rejected]],
		]);
	},
);

const Followed = defineQueue({ name: "followed", queue: { retryBackoff: false, retryDelay: 60, retryLimit: 1 }, schema: Numbered });

database.it(
	"counts and details follow a job from waiting through running and retrying to done, and an unknown job has no details",
	[running("app", [workerBy(Followed, (_job, attempt) => (attempt === 0 ? { afterwards: { fails: "Busy" }, waitsFor: "run" } : "succeeds"))])],
	function* ({ answered, asksInspection, enqueue, job, open, timePasses, untilJob, untilWaiting }) {
		const counts = { activeCount: 0, failedCount: 0, queuedCount: 0, totalCount: 1 };
		const described = { data: { id: 42 }, retryLimit: 1 };
		yield* enqueue("app", Followed, { id: 42 }, { as: "job 42", startAfter: 60 });
		yield* asksInspection("app", "count jobs", (inspection) => inspection.counts(Followed));
		yield* outcomes([
			["counts while waiting", () => answered(), { ...counts, queuedCount: 1 }],
			["job while waiting", () => job("job 42"), expect.objectContaining({ ...described, error: "none", retryCount: 0, state: "created" })],
		]);

		yield* timePasses("1 minute");
		yield* untilWaiting("run");
		yield* asksInspection("app", "count jobs", (inspection) => inspection.counts(Followed));
		yield* outcomes([
			["counts while running", () => answered(), { ...counts, activeCount: 1 }],
			["job while running", () => job("job 42"), expect.objectContaining({ ...described, state: "active" })],
		]);

		yield* open("run");
		yield* untilJob("job 42", "retry");
		yield* asksInspection("app", "count jobs", (inspection) => inspection.counts(Followed));
		yield* outcomes([
			["counts while retrying", () => answered(), { ...counts, queuedCount: 1 }],
			["job while retrying", () => job("job 42"), expect.objectContaining({ ...described, error: "Error: Busy", state: "retry" })],
		]);

		yield* timePasses("1 minute");
		yield* untilJob("job 42", "completed");
		yield* asksInspection("app", "count jobs", (inspection) => inspection.counts(Followed));
		yield* outcomes([
			["counts when done", () => answered(), counts],
			["job when done", () => job("job 42"), expect.objectContaining({ ...described, retryCount: 1, state: "completed" })],
		]);

		yield* asksInspection("app", "look up an unknown job", (inspection) => inspection.getJob(Followed, "00000000-0000-4000-8000-000000000009"));
		expect(yield* answered()).toBe("nothing");
	},
);

const First = defineQueue({ name: "first", queue: { retryLimit: 0 }, schema: Schema.Struct({}) });
const Second = defineQueue({ name: "second", queue: { retryLimit: 0 }, schema: Schema.Struct({}) });
const Busy = defineQueue({ name: "busy", queue: { expireInSeconds: 3600 }, schema: Schema.Struct({}) });
const Deleted = defineQueue({ name: "deleted", schema: Schema.Struct({}) });

database.it(
	"health counts each queue's jobs as they are now and each failed job once, also for a named queue of another process, and a deleted queue as empty",
	[
		running("app", [First, Deleted]),
		running("worker", [Second]),
		holds(First, { active: 1, failed: 1, later: 1, ready: 2 }),
		holds(Second, { active: 2, failed: 2, later: 2, ready: 1 }),
		deletedOutside("deleted", "deleted-dlq"),
	],
	function* ({ answered, asksInspection, monitorPasses, timePasses }) {
		const deleted = { activeCount: 0, deadLetteredCount: 0, failedCount: 0, name: "deleted", queuedCount: 0, readyCount: 0, stalled: false };
		const first = { activeCount: 1, deadLetteredCount: 0, failedCount: 1, name: "first", queuedCount: 3, readyCount: 2, stalled: false };
		const second = { activeCount: 2, deadLetteredCount: 0, failedCount: 2, name: "second", queuedCount: 3, readyCount: 1, stalled: false };

		yield* asksInspection("app", "report health", (inspection) => inspection.health([First, Deleted, Second]));
		expect(yield* answered()).toStrictEqual({
			activeTotal: 3,
			deadLetteredTotal: 0,
			failedTotal: 3,
			jobs: [first, deleted, second],
			queuedTotal: 6,
			readyTotal: 3,
		});

		yield* timePasses("8 days");
		yield* monitorPasses("first", "first-dlq", "second", "second-dlq");
		yield* asksInspection("app", "report health once the failed jobs are removed and the active ones have timed out", (inspection) =>
			inspection.health([First, Second]),
		);
		expect(yield* answered()).toMatchObject({ activeTotal: 0, deadLetteredTotal: 3, failedTotal: 3 });
	},
);

database.it(
	"health calls a queue stalled once a job has been ready for 15 minutes and nobody takes one, but not while a job of it runs",
	[
		running("app", [First, Second]),
		enqueued(First, {}, { as: "a job nobody takes", by: "app" }),
		running("worker", [worker(Busy, { waitsFor: "report" })]),
		enqueued(Busy, {}, { as: "the running report", by: "worker" }),
		waiting("report", "the worker runs one report"),
		enqueued(Busy, {}, { as: "the next report", by: "worker" }),
	],
	function* ({ answered, asksInspection, pgBossClockPasses }) {
		const asksHealth = asksInspection("app", "report health", (inspection) =>
			Effect.map(inspection.health([First, Second, Busy]), ({ jobs }) => jobs.map(({ name, stalled }) => [name, stalled])),
		);
		yield* pgBossClockPasses("14 minutes");
		yield* asksHealth;
		expect(yield* answered()).toStrictEqual([
			["first", false],
			["second", false],
			["busy", false],
		]);

		yield* pgBossClockPasses("16 minutes");
		yield* asksHealth;
		expect(yield* answered()).toStrictEqual([
			["first", true],
			["second", false],
			["busy", false],
		]);
	},
);

const Quoted = defineQueue({ name: "quoted", queue: { expireInSeconds: 45 }, schema: Schema.Struct({ id: Schema.NumberFromString }) });

database.it(
	"a reader in the app's own schema reads the deferral and stored state of a job that another process runs",
	[
		installed("custom_jobs"),
		running("dashboard", [Quoted], { controller: "none", schema: "custom_jobs" }),
		running("worker", [worker(Quoted, { afterwards: { defers: "Quota", until: "tomorrow" }, waitsFor: "quota" })], { schema: "custom_jobs" }),
		enqueued(Quoted, { id: 42 }, { as: "report", by: "dashboard" }),
		waiting("quota", "the worker runs the report"),
	],
	function* ({ deferrals, inspectJobs, open, untilJob }) {
		yield* open("quota");
		yield* untilJob("report", "retry");

		const report = { data: { id: 42 }, expireInSeconds: 45, job: "report", state: "retry" };
		yield* outcomes([
			["deferrals", () => deferrals("dashboard", Quoted), [{ at: "the time the worker asked for", reason: "Quota" }]],
			["stored jobs", () => inspectJobs("dashboard", Quoted), [expect.objectContaining(report)]],
		]);
	},
);
