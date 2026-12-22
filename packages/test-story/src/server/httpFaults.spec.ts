import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { fakeHttpApp, rateLimited } from "#test/fakeHttpApp.ts";

const COMMENTS = "/pulls/7/comments";

fakeHttpApp.it(
	"each scripted failure spoils one comment before the service stores it, and the comment after them succeeds",
	[],
	function* ({ asks, comments, requests, scriptFault }) {
		yield* scriptFault("comment", { kind: "status", reply: { body: { error: "try later" }, status: HttpStatus.fromLiteral("ServiceUnavailable") } });
		yield* scriptFault("comment", { kind: "drop" });
		yield* scriptFault("comment", { kind: "reset" });

		yield* outcomes([
			["status", () => asks(COMMENTS, { body: "first", method: "POST" }), 'HTTP 503 {"error":"try later"}'],
			["drop", () => asks(COMMENTS, { body: "second", method: "POST" }), "connection lost"],
			["reset", () => asks(COMMENTS, { body: "third", method: "POST" }), "HTTP 200, then connection lost"],
			["none left", () => asks(COMMENTS, { body: "fourth", method: "POST" }), 'HTTP 201 {"stored":true}'],
			["stored comments", () => comments(), ["fourth"]],
			[
				"the request log",
				() => requests(),
				[`POST ${COMMENTS} 503`, `POST ${COMMENTS} unanswered`, `POST ${COMMENTS} unanswered`, `POST ${COMMENTS} 201`],
			],
		]);
	},
);

fakeHttpApp.it("a repeated failure for one pull stays until it is lifted and leaves the other pulls alone", [], function* ({ asks, scriptFault }) {
	const outage = yield* scriptFault("pull", { kind: "drop" }, { params: { number: "7" }, repeat: true });
	yield* outcomes([
		["pull 7", () => asks("/pulls/7"), "connection lost"],
		["pull 7 again", () => asks("/pulls/7"), "connection lost"],
		["pull 8", () => asks("/pulls/8"), 'HTTP 200 {"number":"8","title":"Draft"}'],
	]);

	yield* outage.lift;

	expect(yield* asks("/pulls/7")).toBe('HTTP 200 {"number":"7","title":"Draft"}');
});

fakeHttpApp.it("a failure can build each reply from the request and the story's clock", [], function* ({ asks, scriptFault, timePasses }) {
	yield* scriptFault("pull", { kind: "status", reply: rateLimited }, { repeat: true });
	expect(yield* asks("/pulls/7")).toBe('HTTP 429 {"limited":"7","until":60000}');

	yield* timePasses("12 seconds");

	expect(yield* asks("/pulls/8")).toBe('HTTP 429 {"limited":"8","until":72000}');
});
