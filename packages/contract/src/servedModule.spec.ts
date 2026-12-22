import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { moduleStory, noteStored, storeFails } from "#test/moduleStory.ts";

moduleStory.it("alice's create answers the note it stored, and her list then shows it", [], function* ({ create, list }) {
	const created = yield* create("alice", "Groceries");

	yield* outcomes([
		["create answer", created, "note 1: Groceries"],
		["alice's list", () => list("alice"), "note 1: Groceries"],
	]);
});

moduleStory.it("each served operation runs in a span named after its module and operation", [], function* ({ create, list, operationSpans }) {
	yield* create("alice", "Groceries");
	yield* list("alice");

	expect(yield* operationSpans()).toStrictEqual(["ModuleNotes.create", "ModuleNotes.list"]);
});

moduleStory.it("a declared rejection raised in run reaches the client as that rejection", [noteStored("alice", "Groceries")], function* ({ create }) {
	expect(yield* create("alice", "Groceries")).toBe("failed with title taken: You already have a note with that title");
});

moduleStory.it(
	"an undeclared retryable store failure answers ServiceUnavailable in the words the app chose for its outages",
	[storeFails("unavailable")],
	function* ({ create }) {
		expect(yield* create("alice", "Groceries")).toBe("failed with service unavailable: The notes store is resting. Try again in a minute.");
	},
);

moduleStory.it(
	"a defect in the store answers InternalServerError in the words the app chose for unexpected failures",
	[storeFails("defect")],
	function* ({ create }) {
		expect(yield* create("alice", "Groceries")).toBe("failed with internal server error: The notes store broke. We have been told.");
	},
);

moduleStory.it(
	"a retryable store failure in a live query's run answers ServiceUnavailable in the words the app chose for its outages",
	[storeFails("unavailable")],
	function* ({ subscribeList }) {
		expect(yield* subscribeList("alice")).toBe("failed with service unavailable: The notes store is resting. Try again in a minute.");
	},
);

moduleStory.it(
	"a defect in a live query's run answers InternalServerError in the words the app chose for unexpected failures",
	[storeFails("defect")],
	function* ({ subscribeList }) {
		expect(yield* subscribeList("alice")).toBe("failed with internal server error: The notes store broke. We have been told.");
	},
);

moduleStory.it(
	"a bound live query whose run meets a retryable store failure settles with ServiceUnavailable in the words the app chose",
	[storeFails("unavailable")],
	function* ({ watchList }) {
		expect(yield* watchList("alice")).toBe("failed with service unavailable: The notes store is resting. Try again in a minute.");
	},
);

moduleStory.it("a bound live query answers alice's notes over the host's socket", [noteStored("alice", "Groceries")], function* ({ watchList }) {
	expect(yield* watchList("alice")).toBe("note 1: Groceries");
});
