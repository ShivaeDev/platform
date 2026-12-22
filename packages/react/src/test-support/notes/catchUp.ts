import { Effect } from "effect";
import type { World } from "#test/notes/story.ts";

function screens({ browsers }: World) {
	return [...browsers.values()].filter((browser) => !browser.isOffline()).flatMap((browser) => browser.tabs.map(({ driver }) => driver));
}

export function settleScreens(world: World) {
	return Effect.forEach(screens(world), (driver) => driver.settle(), { discard: true });
}

// Every open screen shows what the server has stored by now, except one whose own read the server holds: that one only finishes its other work.
export const catchUp = Effect.fnUntraced(function* (world: World) {
	const { faults } = world.host;
	const reads = (["list", "read"] as const).filter(faults.holds);
	yield* Effect.forEach(reads, faults.reaches);
	yield* reads.length === 0 ? Effect.forEach(screens(world), (driver) => driver.sync(), { discard: true }) : settleScreens(world);
});
