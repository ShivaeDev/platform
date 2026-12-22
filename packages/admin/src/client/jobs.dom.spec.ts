import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { pageTime, rejection } from "#test/jobsReadouts.ts";
import {
	jobsOpen,
	jobsOpenWithBareNames,
	jobsStory,
	mailFails,
	mailHeld,
	nightlyRunFails,
	nightlyUnscheduled,
	oldSyncFailures,
	privateWaits,
	secretMailFails,
	unfitMailFails,
} from "#test/jobsStory.ts";

const MIDNIGHT = pageTime("1970-01-01T00:00:00Z");
const NOTHING_ELSE = { Active: "0", Queued: "0", Ready: "0" };
const MASKED = { "Link": "<redacted>", "Message": "42", "Token": "<redacted>" };
const SECRETS = /one-time|secret/u;
const UNFIT = "The payload no longer fits its queue.";
const TWELVE = Array.from({ length: 12 }, (_, index) => index + 1);

jobsStory.it(
	"Ada finds the mail that failed: how many did, why, when in her own time zone, and the dead letter each left, also when a payload no longer fits its queue",
	[mailFails(42, 7), unfitMailFails, privateWaits, jobsOpen("Ada")],
	function* ({ detail, figures, jobs, opensJob, opensList, queues, rows }) {
		yield* outcomes([
			["health of the page's queues", () => figures("Jobs health"), { Health: { ...NOTHING_ELSE, "Dead-lettered": "3", "Failed": "3" } }],
			["mail's counts", () => figures("Queue counts"), { "Email delivery": { Active: "0", Failed: "3", Queued: "0", Total: "3" } }],
			["the queues to choose from", () => queues(), ["Email delivery", "sync", "Nightly cleanup"]],
			[
				"failed mail, newest first",
				() => rows(),
				[
					{ Attempt: "1", Failure: "Stored data of queue mail does not fit its Schema", Job: "mail 13", Message: UNFIT, State: "failed" },
					{ Attempt: "1", Failure: rejection(7), Job: "mail 7", Link: "—", Message: "7", State: "failed", Token: "—" },
					{ Attempt: "1", Failure: rejection(42), Job: "mail 42", Link: "—", Message: "42", State: "failed", Token: "—" },
				],
			],
			["before she opens one", () => detail(), "no detail"],
		]);

		yield* opensJob("mail 42");
		expect(yield* detail()).toStrictEqual({
			"Attempt": "1",
			"Completed": MIDNIGHT,
			"Created": MIDNIGHT,
			"Failure": rejection(42),
			"ID": "mail 42",
			"Output": expect.stringContaining('"_tag": "WorkerRejected"'),
			"Payload": expect.stringContaining('"id": 42'),
			"Queue": "mail",
			"Retry count / limit": "0 / 0",
			"Started": MIDNIGHT,
			"State": "failed",
		});

		yield* opensJob("mail 13");
		expect(yield* detail()).toMatchObject({ "Completed": pageTime("1970-01-01T00:00:02Z"), "Payload": UNFIT, "State": "failed" });

		yield* opensList("Dead-lettered");
		yield* opensJob("the dead letter of mail 42");
		yield* outcomes([
			["dead letters", () => jobs(), ["the dead letter of mail 13", "the dead letter of mail 7", "the dead letter of mail 42"]],
			[
				"the dead letter",
				() => detail(),
				expect.objectContaining({ "Dead-letter source": "mail 42", "Failure": rejection(42), "Queue": "mail-dlq", "Started": "—" }),
			],
		]);
	},
);

jobsStory.it(
	"no secret of a payload or a failure leaves the server, whoever wrote the failure",
	[secretMailFails, unfitMailFails, ...oldSyncFailures, jobsOpen("Ada")],
	function* ({ answersAsSent, choosesQueue, detail, opensJob, opensList, rows, text }) {
		expect(yield* rows()).toMatchObject([{ Job: "mail 13" }, { ...MASKED, Failure: rejection(42), Job: "mail 42" }]);
		yield* opensList("Dead-lettered");
		yield* opensJob("the dead letter of mail 42");
		yield* outcomes([
			["dead letters", () => rows(), expect.arrayContaining([expect.objectContaining({ ...MASKED, Failure: rejection(42) })])],
			["the page", () => text(), expect.not.stringMatching(SECRETS)],
			["what the server sent", () => answersAsSent("mail", "mail 42", "mail 13"), expect.not.stringMatching(SECRETS)],
		]);

		yield* choosesQueue("sync");
		yield* opensList("Failed");
		yield* opensJob("sync 7");
		yield* outcomes([
			[
				"failures",
				() => Effect.map(rows(), (all) => all.map(({ Failure }) => Failure)),
				["The stored failure could not be read.", "job timed out", "sync rejected: password=<redacted>"],
			],
			["the failure's own record", () => detail(), expect.objectContaining({ Output: expect.not.stringMatching(/secret|cause|stack/u) })],
			["the page", () => text(), expect.not.stringMatching(SECRETS)],
			["what the server sent", () => answersAsSent("sync", "sync 7", "sync 8", "sync 9"), expect.not.stringMatching(SECRETS)],
		]);
	},
);

jobsStory.it(
	"Ada retries mail 42: it is delivered again and leaves the failed mail and the dead letters, and mail 7 stays; mail 13, which no worker can read, fails again",
	[mailFails(42, 7), unfitMailFails, jobsOpen("Ada")],
	function* ({ clicks, deliveries, detail, jobs, opensJob, opensList, refreshes, text, workersFinish }) {
		yield* opensJob("mail 42");
		yield* clicks("Retry job");
		expect(yield* jobs()).toStrictEqual(["mail 13", "mail 7"]);

		yield* workersFinish();
		yield* refreshes("Job detail");
		yield* outcomes([
			["deliveries", () => deliveries(), ["mail 42", "mail 7", "mail 42"]],
			[
				"mail 42",
				() => detail(),
				expect.objectContaining({ "Failure": "No failure recorded.", "Retry count / limit": "1 / 1", "State": "completed" }),
			],
			["the page", () => text(), expect.not.stringContaining("Retry job")],
		]);
		yield* opensList("Dead-lettered");
		expect(yield* jobs()).toStrictEqual(["the dead letter of mail 13", "the dead letter of mail 7"]);

		yield* opensList("Failed");
		yield* opensJob("mail 13");
		yield* clicks("Retry job");
		yield* workersFinish();
		yield* refreshes("Job detail");
		expect(yield* detail()).toMatchObject({ "Retry count / limit": "1 / 1", "State": "failed" });
	},
);

jobsStory.it(
	"Otto may look at the jobs but not act on them: he sees neither button, and the requests behind them are refused",
	[mailFails(42), jobsOpen("Otto")],
	function* ({ choosesQueue, deliveries, detail, opensJob, retriesDirectly, runsDirectly, scheduledRuns, text, workersFinish }) {
		yield* opensJob("mail 42");
		yield* outcomes([
			["mail 42", () => detail(), expect.objectContaining({ State: "failed" })],
			["the page at mail 42", () => text(), expect.not.stringContaining("Retry job")],
		]);
		yield* choosesQueue("scheduled");
		expect(yield* text()).not.toContain("Run now");
		yield* outcomes([
			["his retry", () => retriesDirectly("mail", "mail 42", "Otto"), "forbidden"],
			["his run", () => runsDirectly("scheduled", "Otto"), "forbidden"],
			["the workers", () => workersFinish(), undefined],
			["deliveries", () => deliveries(), ["mail 42"]],
			["runs of the nightly cleanup", () => scheduledRuns(), 0],
		]);
	},
);

jobsStory.it(
	"a retry or a run that cannot apply is refused with its reason",
	[mailFails(42), privateWaits, nightlyUnscheduled],
	function* ({ retriesDirectly, runsDirectly, scheduledRuns }) {
		const deadLetter = "the dead letter of mail 42";
		yield* outcomes([
			["a dead letter in its own queue", () => retriesDirectly("mail-dlq", deadLetter), "mail-dlq is not a registered queue"],
			["a dead letter in mail", () => retriesDirectly("mail", deadLetter), `${deadLetter} is not a failed mail job`],
			["a job that nobody knows", () => retriesDirectly("mail", "an unknown job"), "an unknown job is not a failed mail job"],
			["a failed job that is retried", () => retriesDirectly("mail", "mail 42"), "accepted"],
			["the same job, which has not failed any more", () => retriesDirectly("mail", "mail 42"), "mail 42 is not a failed mail job"],
			["a job of a queue that the page was not given", () => retriesDirectly("private", "the private job"), "private is not a registered queue"],
			["a run of a queue with a payload", () => runsDirectly("mail"), "mail is not a registered queue"],
			["a run of a schedule that the page was not given", () => runsDirectly("weekly"), "weekly is not a registered queue"],
			["a run of a schedule that pg-boss has lost", () => runsDirectly("scheduled"), "scheduled is not a registered queue"],
			["runs of the nightly cleanup", () => scheduledRuns(), 0],
		]);
	},
);

jobsStory.it(
	"Ada sees that mail 99 is running, since when and until when; once it is delivered nothing runs",
	[mailHeld, jobsOpen("Ada")],
	function* ({ heldMailIsDelivered, opensList, refreshes, rows, text }) {
		yield* opensList("Running");
		expect(yield* rows()).toStrictEqual([
			{
				"Attempt": "1",
				"Deadline": pageTime("1970-01-01T00:15:00Z"),
				"Job": "mail 99",
				"Queue": "mail",
				"Started": MIDNIGHT,
				"Time left": "15m left",
			},
		]);
		yield* heldMailIsDelivered();
		yield* refreshes("Job list");
		expect(yield* text()).toContain("No running jobs.");
	},
);

jobsStory.it(
	"Ada sees that the nightly cleanup failed and runs it now, once, through its normal worker",
	[nightlyRunFails, jobsOpen("Ada")],
	function* ({ choosesQueue, clicks, detail, opensJob, refreshes, rows, scheduledRuns, text, workersFinish }) {
		expect(yield* text()).not.toContain("Run now");
		yield* choosesQueue("scheduled");
		const failed = { Attempt: "1", Failure: rejection(0), State: "failed" };
		expect(yield* rows()).toStrictEqual([{ ...failed, Job: "last night's run" }]);
		yield* clicks("Run now");
		expect(yield* text()).toContain("Run requested.");
		yield* workersFinish();
		yield* refreshes("Job list");
		yield* outcomes([
			["runs", () => scheduledRuns(), 2],
			["failed runs", () => rows(), [expect.objectContaining(failed), { ...failed, Job: "last night's run" }]],
		]);
		yield* opensJob("last night's run");
		expect(yield* detail()).toStrictEqual(expect.objectContaining({ "ID": "last night's run", Payload: "null", Queue: "scheduled" }));
	},
);

jobsStory.it(
	"in an app that gives its page bare queue names, Ada pages through twelve failed mails; another list or queue starts at its first page with nothing opened",
	[mailFails(...TWELVE), jobsOpenWithBareNames("Ada")],
	function* ({ choosesQueue, clicks, detail, jobs, opensJob, opensList, paging, queues, rows }) {
		const newestFirst = TWELVE.toReversed().map((id) => `mail ${id}`);
		yield* outcomes([
			["the queues to choose from", () => queues(), ["mail", "sync", "scheduled"]],
			["the newest mail", () => Effect.map(rows(), ([newest]) => newest), { Attempt: "1", Failure: rejection(12), Job: "mail 12", State: "failed" }],
			["first page", () => jobs(), newestFirst.slice(0, 10)],
			["where she is", () => paging(), "Page 1, Next"],
		]);
		yield* opensJob("mail 12");
		yield* clicks("Next");
		yield* outcomes([
			["second page", () => jobs(), newestFirst.slice(10)],
			["where she is", () => paging(), "Previous, Page 2"],
			["the mail she had opened", () => detail(), "no detail"],
		]);
		yield* clicks("Previous");
		expect(yield* jobs()).toStrictEqual(newestFirst.slice(0, 10));

		yield* clicks("Next");
		yield* opensJob("mail 1");
		yield* opensList("Dead-lettered");
		yield* outcomes([
			["dead letters", () => jobs(), newestFirst.slice(0, 10).map((name) => `the dead letter of ${name}`)],
			["where she is", () => paging(), "Page 1, Next"],
			["the mail she had opened", () => detail(), "no detail"],
		]);
		yield* clicks("Next");
		yield* opensJob("the dead letter of mail 1");
		yield* choosesQueue("sync");
		yield* outcomes([
			["sync's failed jobs", () => rows(), []],
			["where she is", () => paging(), "Page 1"],
			["the dead letter she had opened", () => detail(), "no detail"],
		]);
	},
);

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
	"the page says so when pg-boss has stopped",
	[mailFails(42), jobsOpen("Ada")],
	function* ({ alerts, choosesQueue, clicks, opensJob, opensList, pgBossStops, refreshes, runsDirectly }) {
		const failed = "Something went wrong. Try again. Retry";
		const notice = "Something went wrong. Try again.RetryDismiss";
		yield* opensJob("mail 42");
		yield* pgBossStops();
		yield* clicks("Retry job");
		expect(yield* alerts()).toStrictEqual(["Could not retry this job. Refresh and try again."]);
		yield* opensList("Dead-lettered");
		yield* refreshes("Jobs health");
		yield* refreshes("Queue counts");
		expect(yield* alerts()).toStrictEqual([failed, notice]);
		yield* choosesQueue("scheduled");
		yield* clicks("Run now");
		yield* outcomes([
			["alerts", () => alerts(), expect.arrayContaining(["Could not run this schedule."])],
			["the request itself", () => runsDirectly("scheduled"), "jobs unavailable for runScheduleNow"],
		]);
	},
);
