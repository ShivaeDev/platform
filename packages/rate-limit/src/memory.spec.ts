import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { memory } from "#test/memory.ts";

memory.it("refuses excess calls with TooManyRequests and the window's retry time", [], function* ({ attempt, now, useUpWindow }) {
	const started = yield* now();
	expect(yield* useUpWindow()).toStrictEqual(["admitted", "admitted"]);

	const refused = yield* attempt();

	expect(refused).toStrictEqual({ key: "notes:alice", refusal: "TooManyRequests", retryAt: started + 60_000 });
});

memory.it("admits another key while alice's window is full", [], function* ({ attemptAs, useUpWindow }) {
	yield* useUpWindow();

	const bob = yield* attemptAs("notes:bob");

	expect(bob).toBe("admitted");
});

memory.it("refuses before expiry and admits at the window boundary on TestClock", [], function* ({ attempt, passTime, useUpWindow }) {
	yield* useUpWindow();
	yield* passTime("59999 millis");
	expect(yield* attempt()).toMatchObject({ refusal: "TooManyRequests" });

	yield* passTime("1 milli");

	expect(yield* attempt()).toBe("admitted");
});

memory.it("a policy needs a whole positive count and a positive finite window", [], function* ({ limitTo }) {
	yield* outcomes([
		["a count of zero", () => limitTo({ per: 0 }), "invalid limit"],
		["a fractional count", () => limitTo({ per: 1.5 }), "invalid limit"],
		["a window of zero", () => limitTo({ window: 0 }), "invalid limit"],
		["an infinite window", () => limitTo({ window: Number.POSITIVE_INFINITY }), "invalid limit"],
	]);
});

memory.it("forgetting alice's attempts opens her window again, and forgetting bob's does not", [], function* ({ attempt, forget, useUpWindow }) {
	yield* useUpWindow();
	yield* forget("notes:bob");
	expect(yield* attempt()).toMatchObject({ refusal: "TooManyRequests" });

	yield* forget();

	expect(yield* attempt()).toBe("admitted");
});
