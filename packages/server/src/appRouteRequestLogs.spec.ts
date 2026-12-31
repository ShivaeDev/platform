import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { host } from "#test/app-host/story.ts";

const [created, forbidden, failed] = [
	HttpStatus.fromLiteral("Created"),
	HttpStatus.fromLiteral("Forbidden"),
	HttpStatus.fromLiteral("InternalServerError"),
];

host.it(
	"each request to an app's own route is logged once, answered, refused or failed, with how long it took and nothing of the visitor, a refused preflight is not, and only a failure adds its reason",
	[],
	function* ({ leaks, logs, requests, requestsSlow, saidIn }) {
		const secrets = ["authorization", "body", "cookie", "path", "query", "defect"].map((where) => `private-${where}`);
		const sent = {
			body: "private-body",
			headers: { authorization: "Bearer private-authorization", cookie: "session=private-cookie" },
			method: "POST",
		};

		yield* requestsSlow();
		yield* requests("/items/private-path", {
			headers: { "access-control-request-method": "POST", origin: "https://reader.example" },
			method: "OPTIONS",
		});
		yield* outcomes([
			["an answer", () => requests("/items/private-path?secret=private-query", sent), { status: created }],
			["a refusal", () => requests("/refused/private-path?secret=private-query", sent), { status: forbidden }],
			["a failure", () => requests("/failed/private-path?secret=private-query", sent), { body: "", status: failed }],
		]);

		const post = { "http.duration": 0, "http.method": "POST", requestId: expect.stringMatching(/^[a-f0-9-]{36}$/u) };
		yield* outcomes([
			[
				"logs",
				() => logs({ message: "HTTP request" }),
				[
					{ annotations: { "http.duration": 25, "http.method": "GET", "http.route": "/slow", "http.status": HttpStatus.fromLiteral("NoContent") } },
					{ annotations: { ...post, "http.route": "/items/:id", "http.status": created } },
					{ annotations: { ...post, "http.route": "/refused/:id", "http.status": forbidden } },
					{ annotations: { ...post, "http.route": "/failed/:id", "http.status": failed } },
				],
			],
			[
				"defects",
				() => logs({ message: "Route defect" }),
				[{ annotations: { "http.method": "POST", "http.route": "/failed/:id", requestId: post.requestId } }],
			],
			["reason", () => saidIn("The ledger is out of balance, password=<redacted>"), ["log", "report"]],
			["the visitor's secrets", () => leaks(...secrets), []],
		]);
	},
);
