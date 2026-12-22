import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { fakeHttpApp } from "#test/fakeHttpApp.ts";

const DRAFT_7 = 'HTTP 200 {"number":"7","title":"Draft"}';
const DRAFT_8 = 'HTTP 200 {"number":"8","title":"Draft"}';

fakeHttpApp.it(
	"a hold keeps every request of its route waiting while other routes answer, and its release answers them all",
	[],
	function* ({ answer, asks, hold, received, requests, sends }) {
		const held = yield* hold("pull");
		yield* sends("alice", "/pulls/7");
		yield* held.waiting;
		yield* sends("bob", "/pulls/8");
		yield* received("/pulls/8");

		yield* asks("/users/carol");

		expect(yield* requests()).toStrictEqual(["GET /pulls/7 pending", "GET /pulls/8 pending", "GET /users/carol 200"]);

		yield* held.release;

		yield* outcomes([
			["alice", () => answer("alice"), DRAFT_7],
			["bob", () => answer("bob"), DRAFT_8],
		]);
	},
);

fakeHttpApp.it("a held request is answered with what the service knew when it arrived", [], function* ({ answer, asks, hold, renamesPulls, sends }) {
	const held = yield* hold("pull");
	yield* sends("alice", "/pulls/7");
	yield* held.waiting;

	yield* renamesPulls("Final");
	yield* held.release;

	yield* outcomes([
		["alice, who asked before", () => answer("alice"), DRAFT_7],
		["bob, who asks after", () => asks("/pulls/7"), 'HTTP 200 {"number":"7","title":"Final"}'],
	]);
});

fakeHttpApp.it(
	"a hold for the first request to one pull answers the other pulls and every later request",
	[],
	function* ({ asks, hold, requests, sends }) {
		const held = yield* hold("pull", { once: true, params: { number: "7" } });
		expect(yield* asks("/pulls/8")).toBe(DRAFT_8);
		yield* sends("alice", "/pulls/7");
		yield* held.waiting;

		expect(yield* asks("/pulls/7")).toBe(DRAFT_7);

		expect(yield* requests()).toStrictEqual(["GET /pulls/8 200", "GET /pulls/7 pending", "GET /pulls/7 200"]);
	},
);

fakeHttpApp.it(
	"a stall sends one pull's status and leaves its body open, and its release completes the reply",
	[],
	function* ({ answer, asks, completed, requests, sends, stall, status }) {
		const stalled = yield* stall("pull", { params: { number: "7" } });
		yield* sends("alice", "/pulls/7");
		yield* stalled.waiting;
		expect(yield* status("alice")).toBe("HTTP 200");
		expect(yield* asks("/pulls/8")).toBe(DRAFT_8);
		expect(yield* requests()).toStrictEqual(["GET /pulls/7 pending", "GET /pulls/8 200"]);

		yield* stalled.release;

		yield* outcomes([
			["the completed request", () => completed("/pulls/7"), "GET /pulls/7 200"],
			["alice", () => answer("alice"), DRAFT_7],
		]);
	},
);

fakeHttpApp.it(
	"a client that hangs up, while it waits or in the middle of its body, is recorded as unanswered",
	[],
	function* ({ abandoned, hangsUp, hold, sends, stall }) {
		const held = yield* hold("user");
		const stalled = yield* stall("pull");
		yield* sends("alice", "/users/alice");
		yield* sends("bob", "/pulls/7");
		yield* held.waiting;
		yield* stalled.waiting;

		yield* hangsUp("alice");
		yield* hangsUp("bob");

		yield* outcomes([
			["alice, who waited", () => abandoned("/users/alice"), "GET /users/alice unanswered"],
			["bob, who was reading", () => abandoned("/pulls/7"), "GET /pulls/7 unanswered"],
		]);
	},
);
