import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { liveRetryStory } from "#test/liveRetryStory.ts";

for (const failure of ["transport drop", "server outage"] as const) {
	liveRetryStory.it(
		`a ${failure} retries with increasing backoff and reconnects after recovery`,
		[],
		function* ({ attempts, connection, drop, restore, retryIntervals, secondsPass }) {
			expect(yield* connection()).toBe("live");

			yield* drop(failure);
			yield* secondsPass(6);

			const intervals = yield* retryIntervals();
			expect(intervals.length).toBeGreaterThanOrEqual(2);
			expect(intervals[0]).toBeGreaterThanOrEqual(800);
			expect(intervals[0]).toBeLessThanOrEqual(1200);
			expect(intervals[1]).toBeGreaterThan(intervals[0] ?? 0);
			expect(yield* connection()).toBe("reconnecting");
			const beforeRecovery = yield* attempts();

			yield* restore();
			yield* secondsPass(30);

			yield* outcomes([
				["attempts", () => attempts(), beforeRecovery + 1],
				["connection", () => connection(), "live"],
			]);
		},
	);
}

liveRetryStory.it(
	"resume reconnects immediately and resets the next retry's backoff",
	[],
	function* ({ attempts, drop, restore, resume, secondsPass }) {
		yield* drop("transport drop");
		yield* secondsPass(60);
		const beforeResume = yield* attempts();

		yield* restore();
		yield* resume();

		expect(yield* attempts()).toBe(beforeResume + 1);

		yield* drop("transport drop");
		yield* secondsPass(2);

		expect(yield* attempts()).toBeGreaterThan(beforeResume + 1);
	},
);

liveRetryStory.it(
	"a refresh while the subscription waits to retry connects again at once, so the failure it showed is read again",
	[],
	function* ({ drop, refresh }) {
		yield* drop("server outage");

		expect((yield* refresh())[0]).toBe("connecting");
	},
);
