import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { loggedApplicationRoutes } from "#test/app-host/loggedApplicationRoutes.ts";
import { host } from "#test/app-host/story.ts";

host.it(
	"each request to an app's own route is logged once, answered, refused or failed, with how long it took and nothing of the visitor, a refused preflight is not, and only a failure adds its reason",
	[loggedApplicationRoutes],
	function* ({ diagnosticLogs, logMentions, preflight, request, requestSlowRoute }) {
		const secrets = ["authorization", "body", "cookie", "path", "query", "defect"].map((where) => `private-${where}`);
		const sent = {
			body: "private-body",
			headers: { authorization: "Bearer private-authorization", cookie: "session=private-cookie" },
			method: "POST",
		};
		const logged = { "http.duration": 0, "http.method": "POST", requestId: expect.stringMatching(/^[a-f0-9-]{36}$/u) };
		const [created, forbidden, failed] = [
			HttpStatus.fromLiteral("Created"),
			HttpStatus.fromLiteral("Forbidden"),
			HttpStatus.fromLiteral("InternalServerError"),
		];

		yield* requestSlowRoute();
		yield* preflight("/items/private-path", "POST");
		yield* outcomes([
			["an answer", () => request("/items/private-path?secret=private-query", sent), { status: created }],
			["a refusal", () => request("/refused/private-path?secret=private-query", sent), { status: forbidden }],
			["a failure", () => request("/failed/private-path?secret=private-query", sent), { body: "", status: failed }],
		]);

		yield* outcomes([
			[
				"logs",
				() => diagnosticLogs("HTTP request"),
				[
					{
						...logged,
						"http.duration": 25,
						"http.method": "GET",
						"http.route": "/slow",
						"http.status": HttpStatus.fromLiteral("NoContent"),
					},
					{ ...logged, "http.route": "/items/:id", "http.status": created },
					{ ...logged, "http.route": "/refused/:id", "http.status": forbidden },
					{ ...logged, "http.route": "/failed/:id", "http.status": failed },
				],
			],
			["defects", () => diagnosticLogs("Route defect"), [{ "http.method": "POST", "http.route": "/failed/:id", requestId: logged.requestId }]],
			["reason", () => logMentions("The ledger is out of balance, password=<redacted>"), ["The ledger is out of balance, password=<redacted>"]],
			["leaked", () => logMentions(...secrets), []],
		]);
	},
);
