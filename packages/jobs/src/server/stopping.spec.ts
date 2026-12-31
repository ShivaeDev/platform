import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { waitsAt } from "#test/attempts.ts";
import { enqueued, enqueuedEarlier, jobsStory, releaseHeld, running, waiting } from "#test/jobsStory.ts";

const First = defineQueue({ name: "first", schema: Schema.Struct({}) });
const Second = defineQueue({ name: "second", schema: Schema.Struct({}) });
const ready = { level: "Info", message: "Worker ready to take jobs" } as const;

jobsStory.it(
	"a deploy lets the running handler finish before the runtime stops",
	[enqueuedEarlier(First, {}, { as: "held job" }), running("app", [First.handle(() => waitsAt("the handler"))]), waiting("the handler")],
	function* ({ inBackground, interruptions, open, runtimeTimePasses, stop, stored, untilDraining }) {
		const stopping = yield* inBackground(stop("app"));
		yield* untilDraining(1);
		yield* runtimeTimePasses(64_999);

		yield* outcomes([
			["held job", () => stored("first"), [{ job: "held job", state: "active" }]],
			["stop", () => stopping.state(), "under way"],
		]);

		yield* open("the handler");
		yield* stopping.ends();

		yield* outcomes([
			["held job", () => stored("first"), [{ job: "held job", state: "completed" }]],
			["interrupted handlers", () => interruptions(First), []],
		]);
	},
);

jobsStory.it(
	"handlers still running at the 65 second stop timeout are interrupted together, and their jobs run again on the next runtime",
	[
		enqueuedEarlier(First, {}, { as: "first job" }),
		enqueuedEarlier(Second, {}, { as: "second job" }),
		running("app", [First.handle(() => waitsAt("the first handler")), Second.handle(() => waitsAt("the second handler"))]),
		waiting("the first handler"),
		waiting("the second handler"),
	],
	function* ({ inBackground, interruptions, logged, runtimeTimePasses, start, stop, timePasses, untilDraining, untilJob }) {
		const stopping = yield* inBackground(stop("app"));
		yield* untilDraining(2);
		yield* runtimeTimePasses(64_999);
		expect(yield* stopping.state()).toBe("under way");

		yield* runtimeTimePasses(1);
		yield* stopping.ends();

		function timedOut(queue: string) {
			return { level: "Warn", message: `pg-boss worker drain timed out for queue ${queue} after 65000ms; interrupting in-flight work` } as const;
		}
		yield* outcomes([
			["first handler", () => interruptions(First), ["first job before its deadline"]],
			["second handler", () => interruptions(Second), ["second job before its deadline"]],
			["worker reports", () => logged("app"), [ready, timedOut("second"), timedOut("first")]],
		]);

		yield* start("next deploy", [First.handle(() => Effect.void), Second.handle(() => Effect.void)]);
		yield* timePasses("1 hour");
		yield* untilJob("first job", "completed");
		yield* untilJob("second job", "completed");
	},
);

const handled = { message: "Job handled" };
const paused = { message: "Workers paused: another release owns the database, or the database is away" };

jobsStory.it(
	"handing the release to another deployment waits for the running job, and jobs sent meanwhile run once it returns",
	[
		releaseHeld("this deployment"),
		running("app", [First.handle(() => Effect.andThen(waitsAt("the first job"), Effect.logInfo("Job handled")))]),
		running("sibling", [Second.handle(() => Effect.void)]),
		enqueued(First, {}, { as: "job 1" }),
		waiting("the first job"),
	],
	function* ({ enqueue, inBackground, logged, open, release, untilJob, workingQueues }) {
		const handingOver = yield* inBackground(release(false));
		yield* open("the first job");
		yield* handingOver.ends();
		yield* enqueue("app", First, {}, { as: "job 2" });
		yield* enqueue("sibling", Second, {}, { as: "job 3" });

		yield* outcomes([
			["queues that the app works", () => workingQueues("app"), []],
			["queues that the sibling works", () => workingQueues("sibling"), []],
			["log of the app", () => logged("app"), [ready, handled, paused]],
		]);

		yield* release(true);
		yield* untilJob("job 2", "completed");
		yield* untilJob("job 3", "completed");

		expect(yield* logged("app")).toMatchObject([ready, handled, paused, { message: "Workers resumed for database release" }, handled]);
	},
);

jobsStory.it(
	"another deployment that asks for the release after a runtime was told to stop waits for the job that is still running there",
	[
		releaseHeld("this deployment"),
		running("app", [First.handle(() => waitsAt("the handler"))]),
		enqueued(First, {}, { as: "job 1" }),
		waiting("the handler"),
	],
	function* ({ inBackground, open, release, stop, stored, untilDraining }) {
		const stopping = yield* inBackground(stop("app"));
		yield* untilDraining(1);
		const handingOver = yield* inBackground(release(false));

		yield* outcomes([
			["job 1", () => stored("first"), [{ state: "active" }]],
			["hand-over", () => handingOver.state(), "under way"],
		]);

		yield* open("the handler");
		yield* handingOver.ends();
		yield* stopping.ends();

		expect(yield* stored("first")).toMatchObject([{ retryCount: 0, state: "completed" }]);
	},
);

jobsStory.it(
	"a runtime started while another deployment holds the release accepts jobs, and is ready and runs them once the release returns",
	[releaseHeld("another deployment"), running("app", [First.handle(() => Effect.logInfo("Job handled"))]), enqueued(First, {}, { as: "job 42" })],
	function* ({ logged, release, untilJob, workingQueues }) {
		yield* outcomes([
			["log", () => logged("app"), []],
			["queues working", () => workingQueues("app"), []],
		]);

		yield* release(true);
		yield* untilJob("job 42", "completed");

		expect(yield* logged("app")).toMatchObject([ready, handled]);
	},
);
