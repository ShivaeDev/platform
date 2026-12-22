import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { vitestRunner } from "#test/vitestRunner.ts";

vitestRunner.it(
	"what a rollback test, its harness and its finalizer write is gone for the next test, while an isolated block commits elsewhere",
	[],
	function* ({ endings, itemsSeen, runConsumer }) {
		yield* runConsumer();

		yield* outcomes([
			["endings", () => endings(), ["passed", "passed", "passed"]],
			[
				"items seen while writing, by another connection to the isolated block, and afterwards",
				() => itemsSeen(),
				[["body", "harness"], ["committed"], ["seed", "harness"]],
			],
		]);
	},
);

vitestRunner.it(
	"a story that times out still closes its application, then its connections and its database, before the next story starts",
	[],
	function* ({ endings, leftByHangingStory, runHangingStory }) {
		yield* runHangingStory();

		yield* outcomes([
			["endings", () => endings(), ["timed out", "passed"]],
			["left by the hanging story", () => leftByHangingStory(), { database: "dropped", lastWrite: "succeeded", sessions: 0 }],
		]);
	},
);
