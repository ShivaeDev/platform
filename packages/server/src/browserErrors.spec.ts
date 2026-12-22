import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { collector } from "#test/app-host/collector.ts";
import { browserErrors } from "#test/app-host/diagnostics.ts";
import { host, sessionPolicy } from "#test/app-host/story.ts";

host.it(
	"a browser error reaches the exported trace and the log with the text a visitor typed and the secrets in its stack and page address masked",
	[collector(), browserErrors({ log: true })],
	function* ({ reportBrowserError, close, browserReportLogs, browserReportSpans, exportMentions, logMentions }) {
		const response = yield* reportBrowserError(`Unexpected token 'y', "yes, maybe later" is not valid JSON`, {
			stack: "SyntaxError\n    at browserFrame (https://app.test/main.js?password=hidden-stack-password:1:2)",
		});

		yield* close();

		expect(response.status).toBe(HttpStatus.fromLiteral("Accepted"));
		const message = `Unexpected token '<redacted>', "<redacted>" is not valid JSON`;
		const stack = expect.stringContaining("browserFrame (https://app.test/main.js?password=<redacted>");
		yield* outcomes([
			[
				"error report",
				() => browserReportSpans(),
				[{ attributes: { "error.severity": "Error" }, exceptions: [{ "exception.message": message, "exception.stacktrace": stack }] }],
			],
			["error log", () => browserReportLogs(), [{ level: "Error", text: expect.stringContaining(message) }]],
			["page address", () => exportMentions("/items?token=<redacted>"), ["/items?token=<redacted>"]],
			["leaked into the trace", () => exportMentions("yes, maybe later", "hidden-"), []],
			["leaked into the log", () => logMentions("yes, maybe later", "hidden-"), []],
		]);
	},
);

host.it(
	"browser reporting defaults accept signed-out reports without logging or looking up a session",
	[sessionPolicy],
	function* ({ reportBrowserError, browserReportLogs, sessionLookups }) {
		const response = yield* reportBrowserError("before sign-in");

		expect(response.status).toBe(HttpStatus.fromLiteral("Accepted"));
		yield* outcomes([
			["browser logs", () => browserReportLogs(), []],
			["session lookups", () => sessionLookups(), []],
		]);
	},
);

host.it(
	"user attribution adds the signed-in user's id to the HTTP and error spans without requiring a session",
	[sessionPolicy, collector(), browserErrors({ includeUserId: true })],
	function* ({ reportBrowserError, close, browserReportSpans, serverSpan }) {
		yield* reportBrowserError("alice's browser failure", { headers: { authorization: "alice" } });

		yield* close();

		yield* outcomes([
			["error span", () => browserReportSpans(), [{ attributes: { "user.id": "alice" } }]],
			["HTTP span", () => serverSpan("POST /_platform/errors"), { attributes: { "user.id": "alice" } }],
		]);
	},
);

host.it(
	"optional user attribution accepts a signed-out report without a user id",
	[sessionPolicy, collector(), browserErrors({ includeUserId: true })],
	function* ({ reportBrowserError, close, browserReportSpans }) {
		const response = yield* reportBrowserError("signed-out failure");

		yield* close();

		expect(response.status).toBe(HttpStatus.fromLiteral("Accepted"));
		expect(yield* browserReportSpans()).toStrictEqual([
			expect.objectContaining({ attributes: expect.not.objectContaining({ "user.id": expect.anything() }) }),
		]);
	},
);

for (const [description, headers, status] of [
	["a signed-out report", {}, "Unauthorized"],
	["a session-store outage", { authorization: "outage" }, "ServiceUnavailable"],
] as const) {
	host.it(
		`requiring a browser session refuses ${description} without recording the report`,
		[sessionPolicy, collector(), browserErrors({ log: true, requireSession: true })],
		function* ({ reportBrowserError, close, browserReportSpans, browserReportLogs }) {
			const response = yield* reportBrowserError("private failure", { headers });

			yield* close();

			expect(response.status).toBe(HttpStatus.fromLiteral(status));
			yield* outcomes([
				["error reports", () => browserReportSpans(), []],
				["browser logs", () => browserReportLogs(), []],
			]);
		},
	);
}

host.it(
	"requiring a browser session accepts a signed-in report without enabling user attribution",
	[sessionPolicy, collector(), browserErrors({ requireSession: true })],
	function* ({ reportBrowserError, close, browserReportSpans }) {
		const response = yield* reportBrowserError("signed-in failure", { headers: { authorization: "alice" } });

		yield* close();

		expect(response.status).toBe(HttpStatus.fromLiteral("Accepted"));
		expect(yield* browserReportSpans()).toStrictEqual([
			expect.objectContaining({ attributes: expect.not.objectContaining({ "user.id": expect.anything() }) }),
		]);
	},
);

host.it(
	"after a browser report, thirty days passing in one step never wakes the rate limiter's cleanup on the application clock",
	[],
	function* ({ reportBrowserError, daysPass, applicationClockWakeups }) {
		const response = yield* reportBrowserError("before the long wait");

		yield* daysPass(30);

		expect(response.status).toBe(HttpStatus.fromLiteral("Accepted"));
		expect(yield* applicationClockWakeups()).toBe(0);
	},
);
