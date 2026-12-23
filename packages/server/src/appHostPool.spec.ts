import { expect } from "vitest";
import { twoConnections } from "#test/app-host/twoConnections.ts";

twoConnections.it(
	"a host allowed two connections answers six queries at once over the one its listener leaves",
	[],
	function* ({ slowQueriesAtOnce }) {
		expect(yield* slowQueriesAtOnce(6)).toStrictEqual([expect.any(Number)]);
	},
);
