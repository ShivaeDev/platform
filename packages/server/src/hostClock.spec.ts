import { lessThan } from "@shivaedev/test-story/server/outcomeMatchers.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { hostClock } from "#test/hostClock.ts";

const DAY = 24 * 60 * 60 * 1000;

// The story moves a running host, its database and its job worker through days, which only this host with a worker can show.
hostClock.it(
	"a running host passes a day in under a second, and two notes deferred by two days are written on the second day, not before",
	[],
	function* ({ daysPass, deferWrite, elapsedMilliseconds, nextHint, read }) {
		const before = yield* read();
		yield* deferWrite("First publication", 2);
		yield* deferWrite("Second publication", 2);

		yield* daysPass(1);
		yield* outcomes([
			["wall time for the day", () => elapsedMilliseconds(), lessThan(1000)],
			["after a day", () => read(), { notes: [], now: before.now + DAY }],
		]);

		yield* daysPass(1);

		const written = { writtenAt: before.now + 2 * DAY };
		yield* outcomes([
			["change hint", () => nextHint(), "result"],
			["after two days", () => read(), { notes: [written, written], now: before.now + 2 * DAY }],
		]);
	},
	{ timeout: 10_000 },
);
