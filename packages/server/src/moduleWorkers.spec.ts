import { expect } from "vitest";
import { moduleWorkers, replacedPublisher } from "#test/modules/workerStory.ts";

moduleWorkers.it(
	"a publisher the application replaces once is the one its host and both its workers use",
	[replacedPublisher],
	function* ({ complete, index, preview, publish, published }) {
		expect(yield* preview("A draft")).toBe("Replacement: A draft");

		yield* publish("A note");
		yield* index("A task");
		yield* complete();

		expect(yield* published()).toStrictEqual(["Replacement: A note", "Replacement: A task"]);
	},
);
