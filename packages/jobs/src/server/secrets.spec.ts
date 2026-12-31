import { Effect, Redacted, Schema } from "effect";
import { RemoteHttpError } from "@shivaedev/http/errors.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineSchedule } from "#server/defineSchedule.ts";
import { defineQueue } from "#server/definition.ts";
import { enqueued, jobsStory, reached, running } from "#test/jobsStory.ts";

const Mail = defineQueue({
	name: "one-time-mail",
	queue: { retryLimit: 0 },
	schema: Schema.Struct({
		links: Schema.Array(Schema.Struct({ href: Schema.Redacted(Schema.String) })),
		note: Schema.RedactedFromValue(Schema.String),
		subject: Schema.String,
		token: Schema.String,
	}),
});
const LINK = "https://example.com/confirm/one-time-value";
const SUBJECT = "Confirm your email";
const TOKEN = "one-time-token";
const mail = { links: [{ href: Redacted.make(LINK) }], note: Redacted.make("private note"), subject: SUBJECT, token: TOKEN };
const masked = { links: [{ href: "<redacted>" }], note: "<redacted>", subject: SUBJECT, token: "<redacted>" };
const rejected = { _tag: "DeliveryRejected", message: JSON.stringify({ payload: masked }) };

const delivers = Mail.handle((payload) => {
	const secrets = [...payload.links.map(({ href }) => Redacted.value(href)), Redacted.value(payload.note), payload.token];
	const real = secrets.join() === [LINK, "private note", TOKEN].join();
	return Effect.andThen(Effect.logInfo(payload), Effect.fail(real ? { _tag: "DeliveryRejected", payload } : "The worker got other secrets"));
});

jobsStory.it(
	"a worker receives a job's real secrets, which its details, listings, stored failure, logs and log annotations mask",
	[
		running("app", [delivers], { annotations: { component: "mail", token: TOKEN } }),
		enqueued(Mail, mail, { as: "confirmation", underSpan: "request" }),
		reached("confirmation", "failed"),
	],
	function* ({ job, jobLogs, listed, loggedWith, stored }) {
		const annotations = { component: "mail", token: "<redacted>" };
		yield* outcomes([
			["dead letters", () => listed("app", "dead-lettered", Mail), [{ data: masked, sourceOutput: rejected }]],
			["details", () => job("confirmation"), { data: masked, output: rejected }],
			["failed jobs", () => listed("app", "failed", Mail), [{ data: masked, output: rejected }]],
			["log", () => jobLogs("confirmation"), [{ annotations, message: masked }, { annotations }]],
			["logs with a secret", () => loggedWith([LINK, "private note", TOKEN]), []],
			["stored failure", () => stored(Mail.name), [{ output: rejected }]],
		]);
	},
);

const Remote = defineQueue({ name: "remote", queue: { retryLimit: 0 }, schema: Schema.Struct({}) });
const Nightly = defineSchedule({ cron: "17 3 * * *", name: "nightly", queue: { retryLimit: 0 } });
const nightlyFailure = new Error("nightly failed: password=scheduled-secret", {
	cause: new Error("Query failed", { cause: new Error('relation "drafts" does not exist: token=scheduled-secret') }),
});
const refusedCall = new RemoteHttpError({ method: "POST", status: 503, url: "https://user:password@api.example.com/orders?token=private#fragment" });

jobsStory.it(
	"a failed HTTP call is stored without its URL's credentials and query, and a scheduled run logs its own failure without the password in it",
	[
		running("app", [Remote.handle(() => Effect.fail(refusedCall)), Nightly.run(Effect.fail(nightlyFailure).pipe(Effect.tapCause(Effect.logError)))]),
		enqueued(Remote, {}, { as: "remote call" }),
		reached("remote call", "failed"),
	],
	function* ({ jobLogs, loggedWith, runScheduleNow, stored, untilJob }) {
		yield* runScheduleNow("app", Nightly, "nightly run");
		yield* untilJob("nightly run", "failed");

		const failure = { message: "nightly failed: password=<redacted>" };
		const rootCause = 'relation "drafts" does not exist: token=<redacted>';
		yield* outcomes([
			["log of the scheduled run", () => jobLogs("nightly run"), [{ failure, message: [] }, { message: "Job attempt failed" }]],
			["logs with a secret", () => loggedWith(["password@", "private", "scheduled-secret"]), []],
			["stored failure of the scheduled run", () => stored("nightly"), [{ output: { _tag: "Error", ...failure, rootCause } }]],
			["stored failure", () => stored("remote"), [{ output: { _tag: "RemoteHttpError", message: "HTTP 503: POST api.example.com/orders" } }]],
		]);
	},
);
