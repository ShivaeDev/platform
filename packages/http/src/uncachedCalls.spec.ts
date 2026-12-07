import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { outsideReply, readApis } from "#test/http-client/readApis.ts";

const REFRESH = "POST grant_type=refresh_token&refresh_token=private-refresh";

readApis.it("withings, built without cache options, sends every repeated search to the outside API", [], function* ({ read, searches }) {
	const answers = [yield* read("withings"), yield* read("withings")];

	yield* outcomes([
		["answers", () => Effect.succeed(answers), [{ name: "paper" }, { name: "paper" }]],
		["outside searches", searches, ["private search", "private search"]],
	]);
});

readApis.it("a token refresh is sent as a form POST, decoded through the schema and never cached", [], function* ({ refreshesToken, tokenRequests }) {
	const answers = [yield* refreshesToken(), yield* refreshesToken()];

	yield* outcomes([
		["answers", () => Effect.succeed(answers), [{ name: "paper" }, { name: "paper" }]],
		["token requests", tokenRequests, [REFRESH, REFRESH]],
	]);
});

readApis.it(
	"two HTTP 503 token refreshes open withings' circuit, so the third fails as circuit-open without an outside request",
	[outsideReply({ error: "unavailable" }, 503)],
	function* ({ refreshesToken, tokenRequests }) {
		expect([yield* refreshesToken(), yield* refreshesToken()]).toStrictEqual(["withings: status 503", "withings: status 503"]);

		const third = yield* refreshesToken();

		yield* outcomes([
			["third refresh", () => Effect.succeed(third), "withings: circuit-open"],
			["token requests", tokenRequests, [REFRESH, REFRESH]],
		]);
	},
);

readApis.it(
	"an HTTP 429 token refresh with Retry-After: 120 fails with its status and the instant to retry",
	[outsideReply({ error: "slow down" }, 429, { "Retry-After": "120" })],
	function* ({ refreshesToken }) {
		expect(yield* refreshesToken()).toBe("withings: status 429 until 1970-01-01T00:02:00.000Z");
	},
);

readApis.it(
	"an HTTP 429 search with Retry-After: 120 fails with its status and the instant to retry",
	[outsideReply({ error: "slow down" }, 429, { "Retry-After": "120" })],
	function* ({ read }) {
		expect(yield* read()).toBe("food: status 429 until 1970-01-01T00:02:00.000Z");
	},
);

readApis.it(
	"a token answer beyond the 64-byte body limit fails as body-too-large",
	[outsideReply({ name: "x".repeat(100) })],
	function* ({ refreshesToken }) {
		expect(yield* refreshesToken()).toBe("withings: body-too-large");
	},
);

readApis.it(
	"the token refresh log records the POST method, source and path without the form body",
	[],
	function* ({ refreshesToken, recordedLogs, recordedLogText, remoteUrl }) {
		yield* refreshesToken();

		const url = yield* remoteUrl();
		yield* outcomes([
			[
				"request log",
				recordedLogs,
				[{ annotations: { method: "POST", source: "withings", url: `${url}/oauth2/token` }, message: ["Outside API request"] }],
			],
			["logged form body", recordedLogText, expect.not.stringContaining("private")],
		]);
	},
);
