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

liveRetryStory.it(
	"a subscription the server answers with a declared ServiceUnavailable shows it as failed, asks again with increasing backoff and goes live once the service recovers",
	[],
	function* ({ attempts, connection, drop, restore, retryIntervals, secondsPass }) {
		yield* drop("declared outage");
		yield* secondsPass(6);

		const intervals = yield* retryIntervals();
		expect(intervals.length).toBeGreaterThanOrEqual(2);
		expect(intervals[1]).toBeGreaterThan(intervals[0] ?? 0);
		expect(yield* connection()).toBe("failed");
		const beforeRecovery = yield* attempts();

		yield* restore();
		yield* secondsPass(30);

		yield* outcomes([
			["attempts", () => attempts(), beforeRecovery + 1],
			["connection", () => connection(), "live"],
		]);
	},
);

liveRetryStory.it(
	"resume asks a subscription failed with a declared ServiceUnavailable again at once, without waiting for its backoff",
	[],
	function* ({ attempts, drop, restore, resume, secondsPass }) {
		yield* drop("declared outage");
		yield* secondsPass(60);
		const beforeResume = yield* attempts();

		yield* restore();
		yield* resume();

		expect(yield* attempts()).toBe(beforeResume + 1);
	},
);

liveRetryStory.it(
	"a subscription the server answers with a declared NotFound stays failed through time and resume, and asks again only when refreshed",
	[],
	function* ({ attempts, connection, drop, failure, refresh, restore, resumeSettled, secondsPass }) {
		yield* drop("missing record");
		const settled = yield* attempts();

		yield* secondsPass(60);
		yield* resumeSettled();
		yield* secondsPass(1);

		yield* outcomes([
			["attempts", () => attempts(), settled],
			["connection", () => connection(), "failed"],
			["failure", () => failure(), expect.stringContaining("NotFound")],
		]);

		yield* restore();
		yield* refresh();
		yield* secondsPass(1);

		expect(yield* connection()).toBe("live");
	},
);
