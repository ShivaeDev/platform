import { Effect } from "effect";
import type { World } from "#test/notes/story.ts";

// Every open screen shows what the server has stored by now, except one whose own read the server holds: that one only finishes its other work.
export const catchUp = Effect.fnUntraced(function* ({ browsers, host: { faults } }: World) {
	const reads = (["list", "read"] as const).filter(faults.holds);
	yield* Effect.forEach(reads, faults.reaches);
	const tabs = [...browsers.values()].flatMap((browser) => browser.tabs);
	yield* Effect.forEach(tabs, ({ driver }) => (reads.length === 0 ? driver.sync() : driver.settle()));
});
