import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { deniedStory, rejected, watching } from "#test/deniedStory.ts";

for (const rejection of ["NotFound", "Rejected"] as const) {
	deniedStory.it(
		`pushed: ${rejection} settles after one policy check for a minute`,
		[rejected(rejection), watching()],
		function* ({ attempts, minutePasses, policyChecks, shown }) {
			const answer = { NotFound: "failed with not found", Rejected: "failed with rejected" }[rejection];
			expect(yield* shown()).toBe(answer);

			yield* minutePasses();

			yield* outcomes([
				["policy checks", () => policyChecks(), 1],
				["query", () => shown(), answer],
				["subscriptions", () => attempts(), 1],
			]);
		},
	);
}
deniedStory.it("pushed: resume leaves a denial settled", [watching()], function* ({ attempts, minutePasses, policyChecks, resume, shown }) {
	resume();
	yield* minutePasses();

	yield* outcomes([
		["policy checks", () => policyChecks(), 1],
		["query", () => shown(), "failed with read denied"],
		["subscriptions", () => attempts(), 1],
	]);
});
deniedStory.it(
	"pushed: the next reflected command reopens a query without reads that failed with NotFound",
	[rejected("NotFound"), watching("unkeyed")],
	function* ({ allow, attempts, commandSucceeds, shown, untilLive }) {
		expect(yield* shown()).toBe("failed with not found");
		allow();

		yield* commandSucceeds();
		yield* untilLive();

		yield* outcomes([
			["query", () => shown(), "Alice's record"],
			["subscriptions", () => attempts(), 2],
		]);
	},
);
