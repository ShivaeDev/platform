import { expect } from "vitest";
import { poolLifetime } from "#test/poolLifetime.ts";

poolLifetime.it(
	"the connection that hears committed changes outlives the ten minutes of the others and misses no change",
	[],
	function* ({ lifetimePasses, listenerBackend, nextHint, noteIsWritten, subscribe }) {
		yield* subscribe();
		const before = yield* listenerBackend();
		expect(before).toStrictEqual(expect.any(Number));
		yield* noteIsWritten(1);
		expect(yield* nextHint()).toBe("changed 1");

		yield* lifetimePasses();

		expect(yield* listenerBackend()).toBe(before);
		yield* noteIsWritten(2);
		expect(yield* nextHint()).toBe("changed 2");
	},
);
