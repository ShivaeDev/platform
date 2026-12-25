import { Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { releaseHeld } from "#test/postgres/releaseTraits.ts";
import { enqueued, enqueuedEarlier, running, waiting } from "#test/postgres/traits.ts";
import { worker } from "#test/workers.ts";

const First = defineQueue({ name: "first", schema: Schema.Struct({}) });
const Second = defineQueue({ name: "second", schema: Schema.Struct({}) });

database.it(
	"a deploy lets the running handler finish before the runtime stops",
	[
		enqueuedEarlier(First, {}, { as: "held job" }),
		running("app", [worker(First, { waitsFor: "held" })], { finalizesInParallel: true }),
		waiting("held", "the held job's handler is running"),
	],
	function* ({ drainTimePasses, interruptions, job, open, shutdown, stopInBackground, untilPgBossStopsWorking, untilStopped }) {
		yield* stopInBackground("app");
		yield* untilPgBossStopsWorking();
		yield* drainTimePasses(64_999);

		yield* outcomes([
			["held job", () => job("held job"), expect.objectContaining({ state: "active" })],
			["shutdown", () => shutdown("app"), "still stopping"],
		]);

		yield* open("held");
		yield* untilStopped("app");

		yield* outcomes([
			["held job", () => job("held job"), expect.objectContaining({ state: "completed" })],
			["interrupted handlers", () => interruptions(First), []],
		]);
	},
);

database.it(
	"handlers still running at the 65 second stop timeout are interrupted together, and their jobs run again on the next runtime",
	[
		enqueuedEarlier(First, {}, { as: "first job" }),
		enqueuedEarlier(Second, {}, { as: "second job" }),
		running("app", [worker(First, { waitsFor: "first" }), worker(Second, { waitsFor: "second" })], { finalizesInParallel: true }),
		waiting("first", "the first handler is running"),
		waiting("second", "the second handler is running"),
	],
	function* ({ drainTimePasses, interruptions, logged, shutdown, start, stopInBackground, timePasses, untilJob, untilStopped, untilWorkersDrain }) {
		yield* stopInBackground("app");
		yield* untilWorkersDrain(2);
		yield* drainTimePasses(64_999);
		expect(yield* shutdown("app")).toBe("still stopping");

		yield* drainTimePasses(1);
		yield* untilStopped("app");

		yield* outcomes([
			["first handler", () => interruptions(First), ["first job before its deadline"]],
			["second handler", () => interruptions(Second), ["second job before its deadline"]],
			[
				"worker reports",
				() => logged("app"),
				[
					{ level: "Info", message: "Worker ready to take jobs" },
					{ level: "Warn", message: "pg-boss worker drain timed out for queue second after 65000ms; interrupting in-flight work" },
					{ level: "Warn", message: "pg-boss worker drain timed out for queue first after 65000ms; interrupting in-flight work" },
				],
			],
		]);

		yield* start("next deploy", [worker(First, "succeeds"), worker(Second, "succeeds")]);
		yield* timePasses("1 hour");
		yield* untilJob("first job", "completed");
		yield* untilJob("second job", "completed");
	},
);

const thisDeployment = releaseHeld("this deployment");

database.it(
	"handing the release to another deployment waits for the running job, and jobs sent meanwhile run once it returns",
	[
		thisDeployment,
		running("app", [worker(First, { waitsFor: "first" })]),
		running("sibling", [worker(Second, "succeeds")]),
		enqueued(First, {}, { as: "job 1" }),
		waiting("first", "job 1 is running"),
	],
	function* ({ enqueue, handOverRelease, open, takeBackRelease, timeline, untilHandedOver, untilJob, workingQueues }) {
		yield* handOverRelease();
		yield* open("first");
		yield* untilHandedOver();
		yield* enqueue("app", First, {}, { as: "job 2" });
		yield* enqueue("sibling", Second, {}, { as: "job 3" });

		const appPaused = [
			"app: Worker ready to take jobs",
			"job 1 finished",
			"app: Workers paused: another release owns the database, or the database is away",
		];
		yield* outcomes([
			["app queues working", () => workingQueues("app"), []],
			["sibling queues working", () => workingQueues("sibling"), []],
			["app timeline", () => timeline("app"), appPaused],
		]);

		yield* takeBackRelease();
		yield* untilJob("job 2", "completed");
		yield* untilJob("job 3", "completed");

		expect(yield* timeline("app")).toStrictEqual([...appPaused, "app: Workers resumed for database release", "job 2 finished"]);
	},
);

database.it(
	"another deployment that asks for the release after a runtime was told to stop waits for the job that is still running there",
	[
		thisDeployment,
		running("app", [worker(First, { waitsFor: "first" })]),
		enqueued(First, {}, { as: "job 1" }),
		waiting("first", "job 1 is running"),
	],
	function* ({ handOver, handOverRelease, job, open, stopInBackground, untilHandedOver, untilPgBossStopsWorking, untilStopped }) {
		yield* stopInBackground("app");
		yield* untilPgBossStopsWorking();
		yield* handOverRelease();

		yield* outcomes([
			["job 1", () => job("job 1"), expect.objectContaining({ state: "active" })],
			["hand-over", handOver, "waiting"],
		]);

		yield* open("first");
		yield* untilHandedOver();
		yield* untilStopped("app");

		expect(yield* job("job 1")).toMatchObject({ retryCount: 0, state: "completed" });
	},
);

database.it(
	"a runtime started while another deployment holds the release accepts jobs, and is ready and runs them once the release returns",
	[releaseHeld("another deployment"), running("app", [worker(First, "succeeds")]), enqueued(First, {}, { as: "job 42" })],
	function* ({ takeBackRelease, timeline, untilJob, workingQueues }) {
		yield* outcomes([
			["queues working", () => workingQueues("app"), []],
			["timeline", () => timeline("app"), []],
		]);

		yield* takeBackRelease();
		yield* untilJob("job 42", "completed");

		expect(yield* timeline("app")).toStrictEqual(["app: Worker ready to take jobs", "job 42 finished"]);
	},
);
