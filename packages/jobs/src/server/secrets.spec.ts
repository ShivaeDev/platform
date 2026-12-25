import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { RemoteHttpError } from "@shivaedev/http/errors.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineSchedule } from "#server/defineSchedule.ts";
import { defineQueue } from "#server/definition.ts";
import { LINK, Mail, payload, queued, receivedValues } from "#test/confirmation.ts";
import { database } from "#test/postgres/database.ts";
import { enqueued, running } from "#test/postgres/traits.ts";
import { worker } from "#test/workers.ts";

const masked = { links: [{ href: "<redacted>" }], note: "<redacted>", subject: payload.subject, token: "<redacted>" };
const rejected = { _tag: "DeliveryRejected", message: JSON.stringify({ payload: masked }) };

database.it(
	"a worker receives a job's real secrets, which its details, listings, stored failure, logs and log annotations mask",
	queued,
	function* ({ handled, job, listed, listedOutputs, logContext, logged, loggedWith, storedOutput, untilDeadLettered }) {
		yield* untilDeadLettered(Mail, 1);

		expect(receivedValues(yield* handled(Mail))).toStrictEqual([{ links: [LINK], note: "private note", token: payload.token }]);
		yield* outcomes([
			["dead letters", () => listed("app", "dead-lettered", Mail), expect.objectContaining({ jobs: [expect.objectContaining({ data: masked })] })],
			["details", () => job("confirmation"), expect.objectContaining({ data: masked })],
			["failed jobs", () => listed("app", "failed", Mail), expect.objectContaining({ jobs: [expect.objectContaining({ data: masked })] })],
			["listed failure", () => listedOutputs("app", "failed", Mail), [rejected]],
			[
				"log annotations",
				() => logContext("mail attempted"),
				expect.objectContaining({ annotations: { component: "mail", "job.id": expect.any(String), "job.queue": Mail.name, token: "<redacted>" } }),
			],
			["logs", () => logged("app"), expect.arrayContaining([{ level: "Info", message: masked }])],
			["logs with a secret", () => loggedWith([LINK, "private note", payload.token]), []],
			["stored failure", () => storedOutput("confirmation"), rejected],
		]);
	},
);

const Remote = defineQueue({ name: "remote", queue: { retryLimit: 0 }, schema: Schema.Struct({}) });
const Nightly = defineSchedule({ cron: "17 3 * * *", name: "nightly", queue: { retryLimit: 0 } });
const nightlyFailure = new Error("nightly failed: password=scheduled-secret", {
	cause: new Error("Query failed", { cause: new Error('relation "drafts" does not exist: token=scheduled-secret') }),
});
const refusedCall = new RemoteHttpError({ method: "POST", status: 503, url: "https://user:password@api.example.com/orders?token=private#fragment" });

database.it(
	"a failed HTTP call is stored without its URL's credentials and query, and a scheduled run logs its own failure without the password in it",
	[
		running("app", [worker(Remote, { failsWith: refusedCall }), Nightly.run(Effect.fail(nightlyFailure).pipe(Effect.tapCause(Effect.logError)))]),
		enqueued(Remote, {}, { as: "remote call" }),
	],
	function* ({ logged, loggedWith, runScheduleNow, storedOutput, untilJob }) {
		yield* untilJob("remote call", "failed");
		yield* runScheduleNow("app", Nightly, "nightly run");
		yield* untilJob("nightly run", "failed");

		yield* outcomes([
			["logs", () => logged("app"), expect.arrayContaining([{ level: "Error", message: "nightly failed: password=<redacted>" }])],
			["logs with a secret", () => loggedWith(["password@", "private", "scheduled-secret"]), []],
			[
				"stored failure of the scheduled run, with the innermost cause",
				() => storedOutput("nightly run"),
				{ _tag: "Error", message: "nightly failed: password=<redacted>", rootCause: 'relation "drafts" does not exist: token=<redacted>' },
			],
			["stored failure", () => storedOutput("remote call"), { _tag: "RemoteHttpError", message: "HTTP 503: POST api.example.com/orders" }],
		]);
	},
);
