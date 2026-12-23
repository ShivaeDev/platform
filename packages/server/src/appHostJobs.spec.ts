import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { releasedJobs } from "#test/app-host/releasedJobs.ts";

releasedJobs.it(
	"disposing a host whose services run a queue worker stops answering HTTP, then lets the held job finish before disposal completes",
	[],
	function* ({ heldJobFinishes, hostDisposal, hostIsDisposed, hostStarts, httpAnswer, jobRunsHeld, lifecycle }) {
		yield* hostStarts("v1");
		expect(yield* jobRunsHeld("v1", "job 1")).toBe("the v1 host");

		yield* hostIsDisposed("v1");

		yield* outcomes([
			["http while draining", () => httpAnswer("v1"), "refuses connections"],
			["lifecycle while draining", () => lifecycle(), []],
		]);

		yield* heldJobFinishes("job 1");

		yield* outcomes([
			["disposal", () => hostDisposal("v1"), "disposed"],
			["lifecycle", () => lifecycle(), ["job 1 finished", "the v1 host disposed"]],
		]);
	},
);

releasedJobs.it(
	"a migrating host whose release another host replaces pauses its worker and logs the pause while its HTTP keeps answering",
	[],
	function* ({ hostStarts, httpAnswer, readinessOnceTakingJobs, releaseCheckPasses, releaseLines, workingQueues }) {
		yield* hostStarts("v1");
		expect(yield* readinessOnceTakingJobs("v1")).toStrictEqual(["Worker ready to take jobs"]);
		yield* hostStarts("v2");

		yield* releaseCheckPasses("v1");

		yield* outcomes([
			["v1 working queues", () => workingQueues("v1"), []],
			["v1 release lines", () => releaseLines("v1"), ["Workers paused: another release owns the database, or the database is away"]],
			["v1 http", () => httpAnswer("v1"), "answers"],
		]);
	},
);

releasedJobs.it(
	"after an outage of the database the workers of the same release take jobs again",
	[],
	function* ({ databaseGoesAway, databaseIsBack, hostStarts, jobIsEnqueued, jobRanOn, readinessOnceTakingJobs, workingQueues }) {
		yield* hostStarts("v1", { checksEvery: "50 millis" });
		yield* readinessOnceTakingJobs("v1");

		yield* databaseGoesAway("v1");
		expect(yield* workingQueues("v1")).toStrictEqual([]);

		yield* databaseIsBack("v1");
		yield* jobIsEnqueued("v1", "job 1");

		expect(yield* jobRanOn("job 1")).toBe("the v1 host");
	},
);

releasedJobs.it(
	"the new host's worker takes a queued job and logs its readiness only after the old host's worker has finished the job it holds",
	[],
	function* ({
		heldJobFinishes,
		hostStarts,
		jobIsEnqueued,
		jobRanOn,
		jobRunsHeld,
		jobState,
		readinessLines,
		readinessOnceTakingJobs,
		releaseCheckCompletes,
		releaseCheckPasses,
		releaseCheckStarts,
		workingQueues,
	}) {
		yield* hostStarts("v1");
		expect(yield* jobRunsHeld("v1", "job 1")).toBe("the v1 host");
		yield* hostStarts("v2");
		yield* jobIsEnqueued("v2", "job 2");
		yield* releaseCheckStarts("v1");

		yield* releaseCheckPasses("v2");

		yield* outcomes([
			["job 2 while v1 drains", () => jobState("job 2"), "waiting"],
			["v2 working queues while v1 drains", () => workingQueues("v2"), []],
			["v2 readiness lines while v1 drains", () => readinessLines("v2"), []],
		]);

		yield* heldJobFinishes("job 1");
		yield* releaseCheckCompletes("v1");
		yield* releaseCheckPasses("v2");

		yield* outcomes([
			["job 2", () => jobRanOn("job 2"), "the v2 host"],
			["v2 readiness lines", () => readinessOnceTakingJobs("v2"), ["Worker ready to take jobs"]],
		]);
	},
);

releasedJobs.it(
	"a host with only the queue definition logs no readiness and leaves a newer release's worker to take queued jobs at once",
	[],
	function* ({ hostStarts, jobIsEnqueued, jobRanOn, readinessLines }) {
		yield* hostStarts("v1", { runsJobs: false });

		yield* hostStarts("v2");
		yield* jobIsEnqueued("v1", "job 1");

		yield* outcomes([
			["job 1", () => jobRanOn("job 1"), "the v2 host"],
			["v1 readiness lines", () => readinessLines("v1"), []],
		]);
	},
);

releasedJobs.it(
	"a new release that migrates the database but never starts a worker leaves the jobs to the version that runs",
	[],
	function* ({ hostStarts, jobIsEnqueued, jobRanOn, readinessOnceTakingJobs, releaseCheckPasses, releaseLines }) {
		yield* hostStarts("v1");
		yield* readinessOnceTakingJobs("v1");

		yield* hostStarts("v2", { runsJobs: false });
		yield* releaseCheckPasses("v1");
		yield* jobIsEnqueued("v2", "job 1");

		yield* outcomes([
			["job 1", () => jobRanOn("job 1"), "the v1 host"],
			["v1 release lines", () => releaseLines("v1"), []],
		]);
	},
);

releasedJobs.it(
	"while a new release starts and fails again and again, the version that runs works the jobs one release check after each failure",
	[],
	function* ({ hostFails, hostStarts, jobIsEnqueued, jobRanOn, readinessOnceTakingJobs, releaseCheckPasses, workingQueues }) {
		yield* hostStarts("v1");
		yield* readinessOnceTakingJobs("v1");

		for (const job of ["job 1", "job 2", "job 3"]) {
			yield* hostStarts("v2");
			yield* releaseCheckPasses("v1");
			expect(yield* workingQueues("v1")).toStrictEqual([]);

			yield* hostFails("v2");
			yield* releaseCheckPasses("v1");
			yield* jobIsEnqueued("v1", job);
			expect(yield* jobRanOn(job)).toBe("the v1 host");
		}
	},
);

releasedJobs.it(
	"a new release that has worked the queues and fails gives them back to the version that still runs",
	[],
	function* ({ hostFails, hostStarts, jobIsEnqueued, jobRanOn, readinessOnceTakingJobs, releaseCheckPasses }) {
		yield* hostStarts("v1");
		yield* readinessOnceTakingJobs("v1");
		yield* hostStarts("v2");
		yield* releaseCheckPasses("v1");
		yield* releaseCheckPasses("v2");
		expect(yield* readinessOnceTakingJobs("v2")).toStrictEqual(["Worker ready to take jobs"]);

		yield* hostFails("v2");
		yield* releaseCheckPasses("v1");
		yield* jobIsEnqueued("v1", "job 1");

		expect(yield* jobRanOn("job 1")).toBe("the v1 host");
	},
);

releasedJobs.it(
	"going back to the older release hands it the queues without another migration",
	[],
	function* ({ hostStarts, jobIsEnqueued, jobRanOn, readinessOnceTakingJobs, releaseCheckPasses }) {
		yield* hostStarts("v1", { runsJobs: false });
		yield* hostStarts("v2");
		yield* readinessOnceTakingJobs("v2");

		yield* hostStarts("v1", { mode: "check" });
		yield* releaseCheckPasses("v2");
		yield* releaseCheckPasses("v1");
		yield* jobIsEnqueued("v2", "job 1");

		expect(yield* jobRanOn("job 1")).toBe("the v1 host");
	},
);

releasedJobs.it(
	"after a short outage of the database the newer release works the queues again, and the older one that still runs does not take them",
	[],
	function* ({ databaseGoesAway, databaseIsBack, hostStarts, jobIsEnqueued, jobRanOn, readinessOnceTakingJobs, workingQueues }) {
		yield* hostStarts("v1", { checksEvery: "50 millis" });
		yield* readinessOnceTakingJobs("v1");
		yield* hostStarts("v2", { checksEvery: "50 millis" });
		yield* readinessOnceTakingJobs("v2");

		yield* databaseGoesAway("v2");
		yield* databaseIsBack("v2");
		yield* jobIsEnqueued("v1", "job 1");

		yield* outcomes([
			["job 1", () => jobRanOn("job 1"), "the v2 host"],
			["v1 working queues", () => workingQueues("v1"), []],
		]);
	},
);

releasedJobs.it(
	"a newer release that was silent until the older one worked again gets the queues back",
	[],
	function* ({ hostStarts, readinessOnceTakingJobs, releaseCheckPasses, workingQueues }) {
		yield* hostStarts("v1");
		yield* readinessOnceTakingJobs("v1");
		yield* hostStarts("v2");
		yield* releaseCheckPasses("v1");
		yield* releaseCheckPasses("v2");
		for (const _ of Array.from({ length: 5 })) {
			yield* releaseCheckPasses("v1");
		}
		expect(yield* workingQueues("v1")).toStrictEqual(["host.work"]);

		yield* releaseCheckPasses("v2");
		yield* releaseCheckPasses("v1");

		yield* outcomes([
			["v1 working queues", () => workingQueues("v1"), []],
			["v2 working queues", () => workingQueues("v2"), ["host.work"]],
		]);
	},
);

releasedJobs.it(
	"a new release that loses the database while it starts its workers runs its jobs once the database is back",
	[],
	function* ({ connectionBreaksAtNextStart, hostStarts, jobIsEnqueued, jobRanOn, readinessOnceTakingJobs, releaseCheckPasses, releaseLines }) {
		yield* hostStarts("v1");
		yield* readinessOnceTakingJobs("v1");
		yield* hostStarts("v2", { checksEvery: "50 millis" });
		yield* connectionBreaksAtNextStart("v2");

		yield* releaseCheckPasses("v1");
		yield* readinessOnceTakingJobs("v2");
		yield* jobIsEnqueued("v2", "job 1");

		yield* outcomes([
			["job 1", () => jobRanOn("job 1"), "the v2 host"],
			[
				"v2 release lines",
				() => releaseLines("v2"),
				[
					expect.stringMatching("Workers could not start"),
					"Workers paused: another release owns the database, or the database is away",
					"Workers resumed for database release",
				],
			],
		]);
	},
);
