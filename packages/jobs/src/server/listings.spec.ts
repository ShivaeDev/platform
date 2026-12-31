import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { inTurn, retryIn, waitsAt } from "#test/attempts.ts";
import { enqueued, holds, jobsStory, running, storedTogether, waiting } from "#test/jobsStory.ts";
import { installed } from "#test/schemaTraits.ts";

const Numbered = Schema.Struct({ id: Schema.Number });
const Active = defineQueue({
	name: "active-reports",
	queue: { expireInSeconds: 45, retryBackoff: false, retryDelay: 0, retryLimit: 1 },
	schema: Numbered,
	worker: { localConcurrency: 2 },
});

jobsStory.it(
	"active jobs page oldest start first, each with its attempt, its deadline and the time left on PostgreSQL's clock",
	[
		running("app", [Active.handle(({ id }) => waitsAt(`report ${id}`))]),
		enqueued(Active, { id: 2 }, { as: "report 2", startAfter: 5 }),
		enqueued(Active, { id: 1 }, { as: "report 1" }),
		waiting("report 1"),
	],
	function* ({ listed, pages, pgBossTimePasses, untilWaiting }) {
		yield* pgBossTimePasses("5 seconds");
		yield* untilWaiting("report 2");
		yield* pgBossTimePasses("10 seconds");

		const report = { attempt: 1, queue: "active-reports" };
		yield* outcomes([
			[
				"active jobs",
				() => listed("app", "active", Active),
				[
					{ ...report, job: "report 1", timeLeft: "35s" },
					{ ...report, job: "report 2", timeLeft: "40s" },
				],
			],
			["pages of one", () => pages("app", "active", Active, { limit: 1 }), [["report 1"], ["report 2"]]],
		]);
	},
);

const Paged = defineQueue({ name: "paged", queue: { retryLimit: 0 }, schema: Numbered });

jobsStory.it(
	"failed jobs and dead letters page without skipping or repeating one, also when created together or while more fail",
	[
		storedTogether(
			Paged,
			[1, 3, 2, 5, 4].map((id) => ({ as: `job ${id}`, data: { id }, deadLetter: "paged-dlq", id: `00000000-0000-4000-8000-00000000000${id}` })),
		),
		running("app", [Paged.handle(() => Effect.fail("Rejected"))]),
	],
	function* ({ enqueue, page, pages, untilJob }) {
		for (const id of [1, 2, 3, 4, 5]) {
			yield* untilJob(`job ${id}`, "failed");
		}
		const first = yield* page("app", "failed", Paged, { limit: 2 });
		yield* enqueue("app", Paged, { id: 6 }, { as: "job 6" });
		yield* untilJob("job 6", "failed");

		yield* outcomes([
			["failed jobs", () => pages("app", "failed", Paged, { limit: 9 }), [["job 6", "job 5", "job 4", "job 3", "job 2", "job 1"]]],
			["first page", first.jobs, [{ job: "job 5" }, { job: "job 4" }]],
			["pages after it", () => pages("app", "failed", Paged, { cursor: first.next, limit: 2 }), [["job 3", "job 2"], ["job 1"]]],
		]);

		const [newest, ...copies] = (yield* pages("app", "dead-lettered", Paged, { limit: 1 })).flat();
		expect(newest).toBe("copy of job 6");
		expect(copies.sort()).toStrictEqual([1, 2, 3, 4, 5].map((id) => `copy of job ${id}`));
	},
);

const Stored = defineQueue({ name: "stored", queue: { retryLimit: 0 }, schema: Schema.Struct({}) });
const Renamed = defineQueue({ name: "stored", schema: Schema.Struct({ title: Schema.String }) });
const diagnostics = { cause: { message: "cause-secret" }, stack: "stack-secret" };
const rejected = { _tag: "LegacyRejected", message: "rejected: password=<redacted>" };
const timedOut = { _tag: "Error", message: "job timed out" };
const unreadable = { _tag: "UnreadableFailure", message: "The stored failure could not be read." };

jobsStory.it(
	"a failure an older version stored reads as its tag and message without its secrets, one that nobody can read says so, and a job whose payload its queue has outgrown is listed without it",
	[
		running("app", [Stored]),
		enqueued(Stored, {}, { as: "rejected job" }),
		enqueued(Stored, {}, { as: "timed-out job" }),
		enqueued(Stored, {}, { as: "garbled job" }),
		enqueued(Renamed, { title: "Monday" }, { as: "titled job" }),
	],
	function* ({ deadLetter, job, listed, pgBossFails }) {
		yield* pgBossFails("rejected job", { ...diagnostics, _tag: "LegacyRejected", message: "rejected: password=stored-secret" });
		yield* pgBossFails("timed-out job", { value: { ...diagnostics, message: "job timed out" } });
		yield* pgBossFails("garbled job", { value: { message: 42 } });
		yield* pgBossFails("titled job", timedOut);

		const failures = [timedOut, unreadable, timedOut, rejected];
		function toStrictOutput<T extends object>(from: T) {
			return expect.toSatisfy((output) => JSON.stringify(output) === JSON.stringify(from));
		}
		yield* outcomes([
			["job", () => job("rejected job"), { output: toStrictOutput(rejected) }],
			["dead letter", () => deadLetter("rejected job"), { sourceOutput: toStrictOutput(rejected) }],
			["dead letter of the garbled job", () => deadLetter("garbled job"), { sourceOutput: unreadable }],
			["listed failures", () => listed("app", "failed", Stored), failures.map((output) => ({ output: toStrictOutput(output) }))],
			["listed dead letters", () => listed("app", "dead-lettered", Stored), failures.map((output) => ({ sourceOutput: toStrictOutput(output) }))],
			[
				"jobs of the renamed queue",
				() => listed("app", "failed", Renamed),
				[{ data: { title: "Monday" }, job: "titled job" }, { data: "nothing" }, { data: "nothing" }, { data: "nothing" }],
			],
		]);
	},
);

const Followed = defineQueue({ name: "followed", queue: { retryBackoff: false, retryDelay: 60, retryLimit: 1 }, schema: Numbered });

jobsStory.it(
	"counts and details follow a job from waiting through running and retrying to done, and an unknown job has no details",
	[running("app", [Followed.handle(() => inTurn(Effect.andThen(waitsAt("the run"), Effect.fail("Busy")), Effect.void))])],
	function* ({ inspects, enqueue, job, open, timePasses, untilJob, untilWaiting }) {
		const none = { activeCount: 0, failedCount: 0, queuedCount: 0, totalCount: 1 };
		const counts = inspects("app", (inspection) => inspection.counts(Followed));
		yield* enqueue("app", Followed, { id: 42 }, { as: "job 42", startAfter: 60 });
		yield* outcomes([
			["counts while waiting", () => counts, { ...none, queuedCount: 1 }],
			["job while waiting", () => job("job 42"), { data: { id: 42 }, output: null, retryCount: 0, retryLimit: 1, state: "created" }],
		]);

		yield* timePasses("1 minute");
		yield* untilWaiting("the run");
		yield* outcomes([
			["counts while running", () => counts, { ...none, activeCount: 1 }],
			["job while running", () => job("job 42"), { state: "active" }],
		]);

		yield* open("the run");
		yield* untilJob("job 42", "retry");
		yield* outcomes([
			["counts while retrying", () => counts, { ...none, queuedCount: 1 }],
			["job while retrying", () => job("job 42"), { output: { _tag: "Error", message: "Busy" }, state: "retry" }],
		]);

		yield* timePasses("1 minute");
		yield* untilJob("job 42", "completed");
		yield* outcomes([
			["counts when done", () => counts, none],
			["job when done", () => job("job 42"), { retryCount: 1 }],
		]);

		expect(yield* inspects("app", ({ getJob }) => getJob(Followed, "00000000-0000-4000-8000-000000000009"))).toBe("nothing");
	},
);

const First = defineQueue({ name: "first", queue: { retryLimit: 0 }, schema: Schema.Struct({}) });
const Second = defineQueue({ name: "second", queue: { retryLimit: 0 }, schema: Schema.Struct({}) });
const Busy = defineQueue({ name: "busy", queue: { expireInSeconds: 3600 }, schema: Schema.Struct({}) });
const Deleted = defineQueue({ name: "deleted", schema: Schema.Struct({}) });

jobsStory.it(
	"health counts each queue's jobs as they are now and each failed job once, also for a named queue of another process, and a deleted queue as empty",
	[
		running("app", [First]),
		running("worker", [Second]),
		holds(First, { active: 1, failed: 1, later: 1, ready: 2 }),
		holds(Second, { active: 2, failed: 2, later: 2, ready: 1 }),
	],
	function* ({ inspects, monitorPasses, timePasses }) {
		const health = inspects("app", (inspection) => inspection.health([First, Deleted, Second]));
		const deleted = { activeCount: 0, deadLetteredCount: 0, failedCount: 0, name: "deleted", queuedCount: 0, readyCount: 0, stalled: false };
		expect(yield* health).toStrictEqual({
			activeTotal: 3,
			deadLetteredTotal: 0,
			failedTotal: 3,
			jobs: [
				{ ...deleted, activeCount: 1, failedCount: 1, name: "first", queuedCount: 3, readyCount: 2 },
				deleted,
				{ ...deleted, activeCount: 2, failedCount: 2, name: "second", queuedCount: 3, readyCount: 1 },
			],
			queuedTotal: 6,
			readyTotal: 3,
		});

		// By then the failed jobs are removed and the active ones have timed out.
		yield* timePasses("8 days");
		yield* monitorPasses("first", "first-dlq", "second", "second-dlq");
		expect(yield* health).toMatchObject({ activeTotal: 0, deadLetteredTotal: 3, failedTotal: 3 });
	},
);

jobsStory.it(
	"health calls a queue stalled once a job has been ready for 15 minutes and nobody takes one, but not while a job of it runs",
	[
		running("app", [First, Second]),
		enqueued(First, {}, { as: "a job nobody takes" }),
		running("worker", [Busy.handle(() => waitsAt("the report"))]),
		enqueued(Busy, {}, { as: "the running report", by: "worker" }),
		waiting("the report"),
		enqueued(Busy, {}, { as: "the next report", by: "worker" }),
	],
	function* ({ inspects, pgBossTimePasses }) {
		const stalled = inspects("app", ({ health }) =>
			Effect.map(health([First, Second, Busy]), ({ jobs }) => jobs.filter((queue) => queue.stalled).map(({ name }) => name)),
		);
		yield* pgBossTimePasses("14 minutes");
		expect(yield* stalled).toStrictEqual([]);

		yield* pgBossTimePasses("16 minutes");
		expect(yield* stalled).toStrictEqual(["first"]);
	},
);

const Quoted = defineQueue({ name: "quoted", queue: { expireInSeconds: 45 }, schema: Schema.Struct({ id: Schema.NumberFromString }) });

jobsStory.it(
	"a reader in the app's own schema reads the deferral and stored state of a job that another process runs",
	[
		installed("custom_jobs"),
		running("dashboard", [Quoted], { schema: "custom_jobs" }),
		running("worker", [Quoted.handle(() => retryIn("1 day", "Quota"))], { schema: "custom_jobs" }),
		enqueued(Quoted, { id: 42 }, { as: "report", by: "dashboard" }),
	],
	function* ({ inspects, untilJob }) {
		yield* untilJob("report", "retry");

		expect(yield* inspects("dashboard", ({ storedJobs }) => storedJobs(Quoted))).toMatchObject([
			{ data: { id: "42" }, expireInSeconds: 45, output: { jobDeferral: { reason: "Quota" } }, state: "retry" },
		]);
	},
);
