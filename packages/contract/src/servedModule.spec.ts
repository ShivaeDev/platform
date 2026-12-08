import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { moduleStory, noteStored, storeFails } from "#test/moduleStory.ts";

moduleStory.it("alice's create answers the note it stored, and her list then shows it", [], function* ({ create, list }) {
	const created = yield* create("alice", "Groceries");

	yield* outcomes([
		["create answer", () => Effect.succeed(created), "note 1: Groceries"],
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

moduleStory.it("a query without a readPolicy denies an anonymous viewer and answers alice", [noteStored("alice", "Groceries")], function* ({ list }) {
	yield* outcomes([
		["anonymous viewer", () => list("anonymous"), "failed with read denied"],
		["alice", () => list("alice"), "note 1: Groceries"],
	]);
});

moduleStory.it(
	"a read policy that reads the store answers alice's own note and denies bob",
	[noteStored("alice", "Groceries")],
	function* ({ read }) {
		yield* outcomes([
			["alice", () => read("alice", 1), "note 1: Groceries"],
			["bob", () => read("bob", 1), "failed with read denied"],
		]);
	},
);

moduleStory.it(
	"alice's direct read looks her note up once for the read policy and once for run",
	[noteStored("alice", "Groceries")],
	function* ({ noteLookups, read }) {
		const answer = yield* read("alice", 1);

		yield* outcomes([
			["answer", () => Effect.succeed(answer), "note 1: Groceries"],
			["store lookups", () => noteLookups(), 2],
		]);
	},
);

moduleStory.it(
	"a retryable store failure in the read policy of a direct read answers ServiceUnavailable",
	[noteStored("alice", "Groceries"), storeFails("unavailable")],
	function* ({ read }) {
		expect(yield* read("alice", 1)).toBe("failed with service unavailable: The notes store is resting. Try again in a minute.");
	},
);

moduleStory.it(
	"the same read policy denies bob's live subscription to alice's note and sends alice its result",
	[noteStored("alice", "Groceries")],
	function* ({ subscribe }) {
		yield* outcomes([
			["bob", () => subscribe("bob", 1), "failed with read denied"],
			["alice", () => subscribe("alice", 1), "note 1: Groceries"],
		]);
	},
);

moduleStory.it(
	"a command without invalidates announces only the note its write announces, so readers of another note hear nothing",
	[],
	function* ({ create, heardAnnouncements }) {
		yield* create("alice", "Groceries");

		expect(yield* heardAnnouncements()).toStrictEqual(["note 1"]);
	},
);

moduleStory.it(
	"a command whose run contributes its result's note with commandResult announces that note, and readers of another note hear nothing",
	[noteStored("bob", "Taxes"), noteStored("alice", "Taxes")],
	function* ({ heardAnnouncements, touch }) {
		const answer = yield* touch("alice", "Taxes");

		yield* outcomes([
			["answer", () => Effect.succeed(answer), "note 2: Taxes"],
			["announcements", () => heardAnnouncements(), ["note 2"]],
		]);
	},
);

moduleStory.it(
	"a retryable store failure in the read policy of a live subscription answers ServiceUnavailable",
	[noteStored("alice", "Groceries"), storeFails("unavailable")],
	function* ({ subscribe }) {
		expect(yield* subscribe("alice", 1)).toBe("failed with service unavailable: The notes store is resting. Try again in a minute.");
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
