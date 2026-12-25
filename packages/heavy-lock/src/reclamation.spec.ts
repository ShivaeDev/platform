import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { heldBy, killedWhileReclaiming, leftFromBeforeReboot, lockStory, waiting } from "#test/kit.ts";

lockStory.it(
	"when build is killed while four commands wait, one of them takes over its lock and the others go on waiting",
	[heldBy("build"), waiting("lint"), waiting("test"), waiting("typecheck"), waiting("ready")],
	function* ({ lock, statesOf, timePasses }) {
		yield* lock.isLeftBehindBy("build");

		yield* timePasses(1000);

		const states = yield* statesOf("lint", "test", "typecheck", "ready");
		expect(Object.values(states).toSorted()).toStrictEqual(["running", "waiting", "waiting", "waiting"]);
		yield* outcomes([
			["state of the lock's holder", () => Effect.map(lock.holder(), (holder) => states[holder]), "running"],
			["files beside the lock", () => lock.filesBesideLock(), ["heavy-process.lock"]],
		]);
	},
);

for (const [described, contents] of [
	["whose pid now belongs to another process", "reused pid"],
	["that the power failure cut short", "cut short"],
] as const) {
	lockStory.it(`ready takes over a lock from before a reboot ${described}`, [leftFromBeforeReboot(contents)], function* ({ lock, starts, stateOf }) {
		yield* starts("ready");

		yield* outcomes([
			["lock holder", () => lock.holder(), "ready"],
			["ready", () => stateOf("ready"), "running"],
		]);
	});
}

lockStory.it(
	"a run that was killed while it took over a dead lock stops nobody: ready takes the lock and nothing is left beside it",
	[killedWhileReclaiming()],
	function* ({ lock, starts, stateOf, timePasses }) {
		yield* timePasses(60_000);

		yield* starts("ready");

		yield* outcomes([
			["ready", () => stateOf("ready"), "running"],
			["files beside the lock", () => lock.filesBesideLock(), ["heavy-process.lock"]],
		]);
	},
);
