import { expect } from "vitest";
import { changeFeed, feedListens, hasTable, idsFrom, keysOf } from "#test/changeFeed.ts";

const SOURCES = idsFrom(0, 1001);

changeFeed.it(
	"a filter that deletes 1001 rows publishes every deleted row key",
	[feedListens(), hasTable("rows")],
	function* ({ deleteParentlessRows, insertRows, publishedKeys }) {
		yield* insertRows(SOURCES);
		expect(yield* publishedKeys()).toStrictEqual(keysOf("rows", SOURCES));

		yield* deleteParentlessRows();

		expect(yield* publishedKeys()).toStrictEqual([...keysOf("rows", SOURCES), ...keysOf("rows", SOURCES)]);
	},
);
