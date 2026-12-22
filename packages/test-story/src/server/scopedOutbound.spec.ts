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

dispatchers.it(
	"routes through both of Node's dispatcher slots and restores both when the scope fails",
	[],
	function* ({ endsRouting, opensRouting, sends, sent }) {
		yield* opensRouting();
		yield* sends("https://github.com");
		yield* sends("https://example.com");
		yield* endsRouting();
		yield* sends("https://github.com");

		expect(yield* sent()).toStrictEqual([
			"slot 1 sent http://127.0.0.1:4321",
			"slot 1 sent https://example.com",
			"slot 1 sent https://github.com",
			"slot 2 sent http://127.0.0.1:4321",
			"slot 2 sent https://example.com",
			"slot 2 sent https://github.com",
		]);
	},
);
