import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { heldBy, lockStory } from "#test/kit.ts";

lockStory.it(
	"ready, waiting for e2e, says what holds the lock, where, since when and for how long, repeats it after a minute, and says how long it waited once it runs",
	[heldBy("e2e")],
	function* ({ laptopSleeps, lock, printedBy, starts, stateOf, timePasses }) {
		yield* timePasses(30_000);
		yield* starts("ready");
		yield* timePasses(2000);
		expect(yield* printedBy("ready")).toStrictEqual(["heavy-process lock: waiting for pid <pid> running `pnpm e2e` in /repo since <time> (30s)"]);

		yield* laptopSleeps(57_000);
		yield* timePasses(1000);
		yield* lock.releases("e2e");
		yield* timePasses(1000);

		yield* outcomes([
			[
				"printed by ready",
				() => printedBy("ready"),
				[
					"heavy-process lock: waiting for pid <pid> running `pnpm e2e` in /repo since <time> (30s)",
					"heavy-process lock: waiting for pid <pid> running `pnpm e2e` in /repo since <time> (1m 30s)",
					"heavy-process lock: acquired after 1m 1s",
				],
			],
			["ready", () => stateOf("ready"), "running"],
		]);
	},
);

lockStory.it(
	"once build has held the lock for fifteen minutes, the waiting ready says that it may be hung, and build keeps the lock",
	[heldBy("build")],
	function* ({ lock, printedBy, starts, stateOf, timePasses }) {
		yield* timePasses(15 * 60_000 - 1000);
		yield* starts("ready");

		yield* timePasses(1000);

		yield* outcomes([
			[
				"printed by ready",
				() => printedBy("ready"),
				[
					"heavy-process lock: waiting for pid <pid> running `pnpm build` in /repo since <time> (14m 59s)",
					"heavy-process lock: waiting for pid <pid> running `pnpm build` in /repo since <time> (15m 0s); holder may be hung",
				],
			],
			["lock holder", () => lock.holder(), "build"],
			["ready", () => stateOf("ready"), "waiting"],
		]);
	},
);

lockStory.it(
	"when typecheck gets the lock after build, the waiting ready names typecheck at its next poll",
	[heldBy("build")],
	function* ({ lock, printedBy, starts, timePasses }) {
		yield* starts("ready");
		yield* lock.releases("build");
		yield* starts("typecheck");

		yield* timePasses(1000);

		expect(yield* printedBy("ready")).toStrictEqual([
			expect.stringContaining("running `pnpm build`"),
			expect.stringMatching(/ running `pnpm typecheck` in .* since <time> \(1s\)$/u),
		]);
	},
);
