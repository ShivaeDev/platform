import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { lockStory, referenceLock } from "#test/kit.ts";

lockStory.it("publishing the reference holder writes the reference file byte for byte", [], function* ({ lock, protocol }) {
	yield* protocol.publishesReference();

	expect(yield* lock.contents()).toBe(protocol.reference);
});

lockStory.it(
	"ready waits for a live process that another implementation recorded in the reference format, and leaves its file as it was",
	[referenceLock()],
	function* ({ lock, printedBy, starts, stateOf }) {
		const before = yield* lock.contents();

		yield* starts("ready");

		yield* outcomes([
			["lock file", () => lock.contents(), before],
			["ready", () => stateOf("ready"), "waiting"],
			["printed by ready", () => printedBy("ready"), [expect.stringContaining('running `pnpm --filter "@shivaedev/*" test` in /repo/checkout')]],
		]);
	},
);
