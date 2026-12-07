import { expect } from "vitest";
import { application } from "#test/application.ts";

for (const flags of [[], ["--minimal"]] as const) {
	const variant = flags.length === 0 ? "full" : "minimal";
	application.it(`a ${variant} app keeps the starter's story-testing selection`, [], function* ({ createApp, skillSelection }) {
		yield* createApp("my-app", ...flags, "--no-git");

		expect(yield* skillSelection()).toStrictEqual(["story-testing"]);
	});
}
