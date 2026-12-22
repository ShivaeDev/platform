import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { jobsOpen, jobsStory, mailFails, unfitMailFails } from "#test/jobsStory.ts";

jobsStory.it(
	"while the connection is lost the page keeps the jobs it has, and then shows the mail that failed meanwhile",
	[mailFails(42), jobsOpen("Otto")],
	function* ({ alerts, jobs, networkDrops, networkReturns, refreshesOffline, sendsMail, workersFinish }) {
		yield* networkDrops();
		yield* sendsMail(7);
		yield* workersFinish();
		yield* refreshesOffline();
		yield* outcomes([
			["failed mail while offline", () => jobs(), ["mail 42"]],
			["alerts while offline", () => alerts(), []],
		]);

		yield* networkReturns();
		yield* outcomes([
			["failed mail", () => jobs(), ["mail 7", "mail 42"]],
			["alerts", () => alerts(), []],
		]);
	},
);

jobsStory.it(
	"mail 13, whose payload no longer fits its queue, says so and has no retry, and mail 42 beside it is read and retried",
	[mailFails(42), unfitMailFails, jobsOpen("Ada")],
	function* ({ answersAsSent, clicks, detail, figures, jobs, opensJob, opensList, rows, text }) {
		const unfit = "The payload no longer fits its queue.";
		yield* outcomes([
			[
				"failed mail",
				() => rows(),
				[expect.objectContaining({ Job: "mail 13", Message: unfit }), expect.objectContaining({ Job: "mail 42", Message: "42" })],
			],
			["mail's counts", () => figures("Queue counts"), { "Email delivery": expect.objectContaining({ Failed: "2" }) }],
		]);
		yield* opensJob("mail 13");
		yield* outcomes([
			["mail 13", () => detail(), expect.objectContaining({ Payload: unfit, State: "failed" })],
			["the page", () => text(), expect.not.stringMatching(/Retry job|old-secret/u)],
			["what the server sent", () => answersAsSent("mail", "mail 13"), expect.not.stringContaining("old-secret")],
		]);

		yield* opensJob("mail 42");
		yield* clicks("Retry job");
		expect(yield* jobs()).toStrictEqual(["mail 13"]);
		yield* opensList("Dead-lettered");
		expect(yield* rows()).toContainEqual(expect.objectContaining({ Job: "the dead letter of mail 13", Message: unfit }));
	},
);

jobsStory.it("the page says so when pg-boss has stopped", [jobsOpen("Ada")], function* ({ alerts, pgBossStops, refreshes, runsDirectly }) {
	const failed = "Something went wrong. Try again. Retry";
	yield* pgBossStops();
	yield* refreshes("Jobs health");
	yield* refreshes("Queue counts");
	yield* refreshes("Job list");
	yield* outcomes([
		["alerts", () => alerts(), [failed, failed, failed]],
		["a run now", () => runsDirectly("scheduled"), "jobs unavailable for runScheduleNow"],
	]);
});
