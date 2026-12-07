import { expect } from "vitest";
import { aliceSubscribesTo, revalidatesEvery, sharedConnection, streamSession } from "#test/rpc/streamSession.ts";

const streams = [aliceSubscribesTo("identity"), aliceSubscribesTo("profile"), aliceSubscribesTo("accounts"), aliceSubscribesTo("optional")];
streamSession.it(
	"one socket session lookup revalidates all four idle streams at the interval",
	[revalidatesEvery("5 seconds"), sharedConnection, ...streams],
	function* ({ lookupCount, revalidationIntervalPasses }) {
		const before = lookupCount();

		yield* revalidationIntervalPasses();

		expect({ sessionLookups: lookupCount() - before }).toStrictEqual({ sessionLookups: 1 });
	},
);
streamSession.it(
	"signing out ends every idle stream on one socket at the next interval",
	[revalidatesEvery("5 seconds"), sharedConnection, ...streams],
	function* ({ aliceSignsOut, revalidationIntervalPasses, streamEnds }) {
		yield* aliceSignsOut();

		yield* revalidationIntervalPasses();

		expect(yield* streamEnds()).toStrictEqual(["unauthorized", "unauthorized", "unauthorized", "unauthorized"]);
	},
);

streamSession.it(
	"a session-store outage ends every idle stream on one socket as auth unavailable at the next interval",
	[revalidatesEvery("5 seconds"), sharedConnection, ...streams],
	function* ({ revalidationIntervalPasses, sessionStoreBlips, streamEnds }) {
		yield* sessionStoreBlips();

		yield* revalidationIntervalPasses();

		expect(yield* streamEnds()).toStrictEqual(["auth unavailable", "auth unavailable", "auth unavailable", "auth unavailable"]);
	},
);
