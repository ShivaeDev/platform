import { DateTime } from "effect";
import { expect } from "vitest";
import { signals, source } from "#test/signals.ts";

signals.it("until subscribes before it reads, returns the first match and unsubscribes", [], function* ({ lifetime, result, seen, wait }) {
	yield* wait();

	expect(result()).toStrictEqual({ status: "ready" });
	expect(seen()).toStrictEqual(["subscribed: waiting", "subscribed: ready"]);
	expect(lifetime()).toStrictEqual(["subscribed", "unsubscribed"]);
});

signals.it("collectUntil returns every signal up to the match", [], function* ({ result, wait }) {
	yield* wait(true);

	expect(result()).toStrictEqual([{ status: "waiting" }, { status: "ready" }]);
});

for (const [name, collect, last] of [
	["until", false, '{"status":"waiting"}'],
	["collectUntil", true, '[{"status":"waiting"}]'],
] as const) {
	signals.it(
		`${name} stops on live time, names the signal and the last value, and leaves the story's time alone`,
		[source("clock")],
		function* ({ ending, time, wait }) {
			yield* wait(collect);

			expect(yield* time()).toBe(0);
			expect(ending()).toBe(
				`failed with SignalNotReceived: Signal "ready" never arrived: the live-time deadline expired.\nLast value seen: ${last}\nhelp: Check that the action emits this signal and that the predicate matches its expected value.`,
			);
		},
	);
}

signals.it("a wait that runs out of time unsubscribes", [source("quiet")], function* ({ lifetime, wait }) {
	yield* wait();

	expect(lifetime()).toStrictEqual(["subscribed", "unsubscribed"]);
});

signals.it("says that the stream ended when it ends without a value", [source("empty")], function* ({ ending, wait }) {
	yield* wait();

	expect(ending()).toContain('Signal "ready" never arrived: the stream ended.\nLast value seen: (no values received)\nhelp:');
});

signals.it("keeps the failure of the source", [source("failed")], function* ({ ending, wait }) {
	yield* wait();

	expect(ending()).toBe("failed with source failed");
});

signals.it(
	"stops on live time under a clock that is not a TestClock",
	[source("boundary")],
	function* ({ ending, wait }) {
		yield* wait();

		expect(ending()).toContain('Signal "ready" never arrived: the live-time deadline expired.');
	},
	{ clock: DateTime.makeUnsafe("2026-10-17T12:34:56.000Z") },
);
