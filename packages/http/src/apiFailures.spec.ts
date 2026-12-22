import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { answers, loses, outsideApi, setsNoTimeout, staysSilent } from "#test/outside-api/story.ts";

const TOKEN = "/oauth2/token";

outsideApi.it(
	"a revoked grant tells the app why in the shape it asked for, with the token in the answer masked",
	[answers(TOKEN, 400, { error: "invalid_grant", "refresh_token": "tok-private" }), answers("/oauth2/other", 400, { message: "try later" })],
	function* ({ changes, explanation }) {
		const revoked = yield* changes(TOKEN, { "refresh_token": "tok-private" });

		yield* outcomes([
			["refresh", revoked, "status 400"],
			["explanation", explanation, { errorBody: { error: "invalid_grant" }, excerpt: '{"error":"invalid_grant","refresh_token":"<redacted>"}' }],
			["refusal in another shape", () => changes("/oauth2/other", {}), "status 400"],
			["its explanation", explanation, { errorBody: "none", excerpt: '{"message":"try later"}' }],
		]);
	},
);

outsideApi.it(
	"an API that asks the app to come back later names the time, in seconds or as a date, and nonsense names none",
	[
		answers("/foods/seconds", 429, {}, { "retry-after": "120" }),
		answers("/foods/date", 429, {}, { "retry-after": "Thu, 01 Jan 1970 01:00:00 GMT" }),
		answers("/foods/nonsense", 429, {}, { "retry-after": "soon" }),
		answers("/foods/maintenance", 503, {}, { "retry-after": "120" }),
	],
	function* ({ looksUp, timePasses }) {
		yield* timePasses("10 seconds");

		yield* outcomes([
			["in 120 seconds", () => looksUp("seconds"), "status 429, again at 00:02:10"],
			["at a date", () => looksUp("date"), "status 429, again at 01:00:00"],
			["nonsense", () => looksUp("nonsense"), "status 429"],
			["maintenance", () => looksUp("maintenance"), "status 503, again at 00:02:10"],
		]);
	},
);

outsideApi.it(
	"an API that sends no headers, or headers and no body, is given up after the app's five seconds",
	[staysSilent("oats", "headers"), staysSilent("apples", "body")],
	function* ({ looksUpFor, requestIsGivenUp }) {
		yield* outcomes([
			["no headers", () => looksUpFor("5 seconds", "oats"), "timeout"],
			["its request", () => requestIsGivenUp("/foods/oats"), "given up"],
			["no body", () => looksUpFor("5 seconds", "apples"), "timeout"],
			["its request", () => requestIsGivenUp("/foods/apples"), "given up"],
		]);
	},
);

outsideApi.it(
	"an app that sets no timeout gives up a silent API after thirty seconds",
	[setsNoTimeout, staysSilent("oats", "headers")],
	function* ({ looksUpFor }) {
		expect(yield* looksUpFor("30 seconds", "oats")).toBe("timeout");
	},
);

outsideApi.it(
	"an API that loses the connection, before or during its answer, fails as transport",
	[loses("oats", "before it answers"), loses("apples", "after its headers")],
	function* ({ looksUp }) {
		yield* outcomes([
			["before the answer", () => looksUp("oats"), "transport"],
			["during the answer", () => looksUp("apples"), "transport"],
		]);
	},
);

outsideApi.it(
	"a refused call leaves its token and its query out of every log, span and failure, and the log shows the order's id as :id",
	[answers("/orders/4711/sync", 400, { error: "invalid_grant", "refresh_token": "tok-private" })],
	function* ({ changes, logLines, seenIn }) {
		expect(yield* changes("/orders/4711/sync?email=ada@private.example", { "refresh_token": "tok-private" })).toBe("status 400");

		yield* outcomes([
			["token seen in", () => seenIn("tok-private"), []],
			["query seen in", () => seenIn("private.example"), []],
			["log", logLines, [{ method: "POST", source: "foods", url: expect.stringMatching(/^http:\/\/127\.0\.0\.1:\d+\/orders\/:id\/sync$/u) }]],
			["path seen in", () => seenIn("/orders/"), ["log", "span"]],
		]);
	},
);
