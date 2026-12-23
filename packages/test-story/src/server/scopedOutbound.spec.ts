import { expect } from "@effect/vitest";
import { outcomes } from "#server/outcomes.ts";
import { dispatchers } from "#test/dispatchers.ts";
import { concurrentProviders, overlappingProviders, scopedOutbound } from "#test/scopedOutbound.ts";

scopedOutbound.it(
	"reaches two providers that start at the same time, and the one that stays when the other closes",
	[concurrentProviders],
	function* ({ closes, replyFrom }) {
		yield* outcomes([
			["first provider", () => replyFrom("first.test"), "first"],
			["second provider", () => replyFrom("second.test"), "second"],
		]);

		yield* closes("first");

		expect(yield* replyFrom("second.test")).toBe("second");
	},
);

scopedOutbound.it("a shared host goes to the newest provider, then back to the older one", [overlappingProviders], function* ({ closes, replyFrom }) {
	expect(yield* replyFrom("shared.test")).toBe("second");

	yield* closes("second");

	expect(yield* replyFrom("shared.test")).toBe("first");
});

dispatchers.it("routes the requests of Node's own fetch and of an older Undici in the app's dependencies", [], function* ({ answerTo }) {
	yield* outcomes([
		["this Node version", () => answerTo("fetch of this Node version", "https://github.com/user"), '"ada"'],
		["an older Undici", () => answerTo("fetch of an older Undici", "https://github.com/user"), '"ada"'],
	]);
});
