import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { applicationRoutes } from "#test/app-host/applicationRoutes.ts";
import { browserErrors, browserTraces } from "#test/app-host/diagnostics.ts";
import { host, sessionPolicy } from "#test/app-host/story.ts";
import { collector } from "#test/app-host/telemetry.ts";

const PROBLEM_JSON = "application/problem+json";

for (const path of ["/rpc", "/api/auth/get-session"]) {
	host.it(
		`a foreign-origin preflight to ${path} is refused with a 403 problem naming the local-only rule`,
		[applicationRoutes()],
		function* ({ problem }) {
			expect(
				yield* problem(path, { headers: { "access-control-request-method": "POST", origin: "https://reader.example" }, method: "OPTIONS" }),
			).toStrictEqual({
				contentType: PROBLEM_JSON,
				problem: { detail: "Local same-origin requests only", status: 403, title: "Forbidden", type: "about:blank" },
				status: HttpStatus.fromLiteral("Forbidden"),
			});
		},
	);
}

for (const { body, contentType, detail, name, status, title } of [
	{
		body: "\u0000",
		contentType: "application/x-protobuf",
		detail: "Browser traces are accepted only as OTLP JSON",
		name: "a protobuf trace export",
		status: "UnsupportedMediaType",
		title: "Unsupported Media Type",
	},
	{
		body: JSON.stringify({ resourceSpans: [{ scopeSpans: "not spans" }] }),
		contentType: "application/json",
		detail: "The body is not an OTLP JSON trace export",
		name: "a JSON body that is not a trace export",
		status: "BadRequest",
		title: "Bad Request",
	},
	{
		body: JSON.stringify({ padding: "x".repeat(600 * 1024) }),
		contentType: "application/json",
		detail: "Browser trace exports are limited to 512 KiB",
		name: "a trace export over 512 KiB",
		status: "PayloadTooLarge",
		title: "Content Too Large",
	},
] as const) {
	host.it(`${name} is refused with a ${HttpStatus.fromLiteral(status)} problem`, [collector(), browserTraces], function* ({ problem }) {
		expect(yield* problem("/_platform/otlp/v1/traces", { body, headers: { "content-type": contentType }, method: "POST" })).toStrictEqual({
			contentType: PROBLEM_JSON,
			problem: { detail, status: HttpStatus.fromLiteral(status), title, type: "about:blank" },
			status: HttpStatus.fromLiteral(status),
		});
	});
}

host.it("a browser error report that is not a report is refused with a 400 problem", [], function* ({ problem }) {
	expect(yield* problem("/_platform/errors", { body: "{}", headers: { "content-type": "application/json" }, method: "POST" })).toStrictEqual({
		contentType: PROBLEM_JSON,
		problem: { detail: "The body is not a browser error report", status: 400, title: "Bad Request", type: "about:blank" },
		status: HttpStatus.fromLiteral("BadRequest"),
	});
});

host.it(
	"a signed-out browser report refused for its missing session answers a 401 problem asking to sign in",
	[sessionPolicy, browserErrors({ requireSession: true })],
	function* ({ problem }) {
		expect(
			yield* problem("/_platform/errors", {
				body: JSON.stringify({ kind: "error", message: "failure", url: "https://app.example/" }),
				headers: { "content-type": "application/json" },
				method: "POST",
			}),
		).toStrictEqual({
			contentType: PROBLEM_JSON,
			problem: { detail: "Sign in to report browser errors", status: 401, title: "Unauthorized", type: "about:blank" },
			status: HttpStatus.fromLiteral("Unauthorized"),
		});
	},
);

host.it(
	"a session-store outage answers a browser report with a 503 problem that keeps the outage's message private",
	[sessionPolicy, browserErrors({ requireSession: true })],
	function* ({ problem }) {
		expect(
			yield* problem("/_platform/errors", {
				body: JSON.stringify({ kind: "error", message: "failure", url: "https://app.example/" }),
				headers: { authorization: "outage", "content-type": "application/json" },
				method: "POST",
			}),
		).toStrictEqual({
			contentType: PROBLEM_JSON,
			problem: { status: 503, title: "Service Unavailable", type: "about:blank" },
			status: HttpStatus.fromLiteral("ServiceUnavailable"),
		});
	},
);
