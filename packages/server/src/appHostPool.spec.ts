import { expect } from "vitest";
import { twoConnections } from "#test/app-host/twoConnections.ts";

twoConnections.it(
	"a host allowed two connections answers six queries at once over the one its listener leaves, and its native pool lends that same one",
	[],
	function* ({ nativePoolBackend, slowQueriesAtOnce }) {
		const backends = yield* slowQueriesAtOnce(6);

		expect(backends).toStrictEqual([expect.any(Number)]);
		expect([yield* nativePoolBackend()]).toStrictEqual(backends);
	},
);
