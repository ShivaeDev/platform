import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { rateLimits } from "#test/rateLimits.ts";

const REFUSED = { key: "notes:alice", refusal: "TooManyRequests", retryAt: expect.any(Number) };

rateLimits.it(
	"alice may write two notes a minute: the third is refused with the time to come back, which asking again does not move, and bob has his own two",
	[],
	function* ({ attempt, secondsPass }) {
		yield* outcomes([
			["first", () => attempt(), "admitted"],
			["second", () => attempt(), "admitted"],
		]);
		const third = yield* attempt();
		yield* outcomes([
			["third", () => attempt(), REFUSED],
			["bob", () => attempt({ key: "notes:bob" }), "admitted"],
		]);

		yield* secondsPass(29);

		yield* outcomes([["the time to come back", () => attempt(), third]]);
	},
);

rateLimits.it("alice gets one of her two notes back after half a minute, and both after a whole one", [], function* ({ attempt, secondsPass }) {
	yield* attempt();
	yield* attempt();

	yield* secondsPass(30);
	yield* outcomes([
		["after half a minute", () => attempt(), "admitted"],
		["right after it", () => attempt(), REFUSED],
	]);
	yield* secondsPass(60);

	yield* outcomes([
		["first after a whole minute", () => attempt(), "admitted"],
		["second after a whole minute", () => attempt(), "admitted"],
		["third after a whole minute", () => attempt(), REFUSED],
	]);
});

rateLimits.it("whoever has to wait for longer than a moment reads for how long", [], function* ({ secondAttemptWithin }) {
	yield* outcomes([
		["a minute", () => secondAttemptWithin("1 minute"), "Too many attempts. Wait a moment and try again."],
		["an hour", () => secondAttemptWithin("1 hour"), "Too many attempts. Try again in 60 minutes."],
		["a day", () => secondAttemptWithin("1 day"), "Too many attempts. Try again in 24 hours."],
	]);
});

rateLimits.it("an app can show alice how many attempts she has left", [], function* ({ attemptsLeft, secondsPass }) {
	yield* outcomes([
		["after the first", attemptsLeft, 1],
		["after the second", attemptsLeft, 0],
	]);

	yield* secondsPass(60);

	yield* outcomes([["a minute later", attemptsLeft, 1]]);
});

rateLimits.it("of two servers that want the last call at the same time, one gets it", [], function* ({ raceForLastCall }) {
	expect(yield* raceForLastCall()).toStrictEqual([
		["admitted", REFUSED],
		[REFUSED, "admitted"],
	]);
});

rateLimits.it("an attempt counts although the operation behind it fails and rolls back", [], function* ({ attemptsWithWrongPassword }) {
	yield* outcomes([
		["first", () => attemptsWithWrongPassword("before the transaction"), "WrongPassword"],
		["second", () => attemptsWithWrongPassword("before the transaction"), "WrongPassword"],
		["third", () => attemptsWithWrongPassword("before the transaction"), "TooManyRequests"],
	]);
});

rateLimits.it(
	"a limit inside a transaction, which a rollback would forget, tells the developer to move it",
	[],
	function* ({ attemptsWithWrongPassword }) {
		expect(yield* attemptsWithWrongPassword("inside the transaction")).toContain("Call rateLimit before the transaction starts");
	},
);

rateLimits.it("forgetting alice's attempts fills her bucket again, and forgetting bob's does not", [], function* ({ attempt, forgets }) {
	yield* attempt({ per: 1 });
	yield* forgets("notes:bob");
	expect(yield* attempt({ per: 1 })).toStrictEqual(REFUSED);

	yield* forgets("notes:alice");

	expect(yield* attempt({ per: 1 })).toBe("admitted");
});

rateLimits.it(
	"once their buckets are full again, the next new visitor leaves only their own row",
	[],
	function* ({ attempt, keptKeys, secondsPass }) {
		yield* attempt({ key: "sign-in:203.0.113.10" });
		yield* attempt({ key: "sign-in:203.0.113.20" });
		yield* attempt({ key: "codes:203.0.113.10", window: "1 hour" });

		yield* secondsPass(60);
		yield* attempt({ key: "sign-in:203.0.113.30" });

		expect(yield* keptKeys()).toStrictEqual(["codes:203.0.113.10", "sign-in:203.0.113.30"]);
	},
);

rateLimits.it("nobody is admitted while the table is gone, and a retry does not help", [], function* ({ attempt, tableIsGone }) {
	yield* tableIsGone();

	expect(yield* attempt()).toStrictEqual({ isRetryable: false, refusal: "SqlError" });
});

rateLimits.it("a policy needs a whole positive count and a positive finite window", [], function* ({ attempt }) {
	const invalid = expect.stringContaining("RangeError");
	yield* outcomes([
		["a count of zero", () => attempt({ per: 0 }), invalid],
		["a fractional count", () => attempt({ per: 1.5 }), invalid],
		["a window of zero", () => attempt({ window: 0 }), invalid],
		["an infinite window", () => attempt({ window: Number.POSITIVE_INFINITY }), invalid],
	]);
});
