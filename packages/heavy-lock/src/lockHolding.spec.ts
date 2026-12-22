import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { ci, heldBy, inheritsHolderIdOf, lockStory, noSettings, processArguments, psFails, running } from "#test/kit.ts";

lockStory.it(
	'when ready\'s work fails with "build failed", ready ends with that failure and frees its lock',
	[running("ready")],
	function* ({ fails, lock, stateOf }) {
		expect(yield* lock.holder()).toBe("ready");

		yield* fails("ready", "build failed");

		yield* outcomes([
			["lock holder", () => lock.holder(), "nobody"],
			["ready", () => stateOf("ready"), 'failed with "build failed"'],
		]);
	},
);

lockStory.it(
	"lint, started inside ready's hold, runs at once with ready's holder id, and ready keeps the lock when lint finishes",
	[running("ready")],
	function* ({ finishes, holderIdGivenTo, lock, starts, stateOf }) {
		yield* starts("lint", { inside: "ready" });

		yield* outcomes([
			["lint", () => stateOf("lint"), "running"],
			["lint's holder id", () => holderIdGivenTo("lint"), "ready's holder id"],
		]);

		yield* finishes("lint");

		expect(yield* lock.holder()).toBe("ready");
	},
);

lockStory.it(
	"ready, inheriting the holder id of a build that is already over, takes a lock of its own",
	[inheritsHolderIdOf("build")],
	function* ({ holderIdGivenTo, lock, starts }) {
		yield* starts("ready");

		yield* outcomes([
			["lock holder", () => lock.holder(), "ready"],
			["ready's holder id", () => holderIdGivenTo("ready"), "ready's holder id"],
		]);
	},
);

lockStory.it(
	"in CI, ready runs at once beside typecheck's lock, without a holder id",
	[heldBy("typecheck"), ci()],
	function* ({ holderIdGivenTo, lock, starts, stateOf }) {
		yield* starts("ready");

		yield* outcomes([
			["lock holder", () => lock.holder(), "typecheck"],
			["ready", () => stateOf("ready"), "running"],
			["ready's holder id", () => holderIdGivenTo("ready"), "no holder id"],
		]);
	},
);

lockStory.it(
	"on a machine without ps, ready runs at once beside typecheck's lock, without a holder id, and prints one notice line",
	[heldBy("typecheck"), psFails("missing")],
	function* ({ holderIdGivenTo, lock, printedBy, starts, stateOf }) {
		yield* starts("ready");

		yield* outcomes([
			["lock holder", () => lock.holder(), "typecheck"],
			["ready", () => stateOf("ready"), "running"],
			["ready's holder id", () => holderIdGivenTo("ready"), "no holder id"],
			["printed by ready", () => printedBy("ready"), ["heavy-process lock: ps is not on the PATH, so this command runs without the lock."]],
		]);
	},
);

lockStory.it(
	"with nothing configured, a program locks the path in HOME that every repository shares, and the lock names the program by its arguments",
	[noSettings(), processArguments("scripts/build.ts", "--target", "heavy build")],
	function* ({ lock, protocol, starts }) {
		yield* starts("ready");

		yield* outcomes([
			["lock holder", () => lock.holder("HOME"), "ready"],
			["recorded holder", () => protocol.recordedHolder("HOME"), expect.objectContaining({ command: "scripts/build.ts --target heavy build" })],
		]);
	},
);
