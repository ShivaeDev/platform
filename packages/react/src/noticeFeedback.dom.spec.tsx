import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { noticesStory } from "#test/notices/story.tsx";
import { formSubmitted, noticeScreen, refreshFailed, removalHeldAcrossSessionChange } from "#test/notices/traits.ts";

noticesStory.it("a failed refresh publishes Refresh failed and keeps the shown notes", [noticeScreen()], function* ({ breakRefresh, notices, rows }) {
	yield* breakRefresh();

	yield* outcomes([
		["notices", () => notices(), ["Refresh failed"]],
		["rows", () => rows(), "existing"],
	]);
});

noticesStory.it("rendering again after a failed refresh publishes nothing more", [refreshFailed()], function* ({ notices, renderAgain }) {
	yield* renderAgain();

	expect(yield* notices()).toStrictEqual(["Refresh failed"]);
});

noticesStory.it("a second failed refresh publishes its own notice", [refreshFailed()], function* ({ notices, refresh }) {
	yield* refresh();

	expect(yield* notices()).toStrictEqual(["Refresh failed", "Refresh failed"]);
});

noticesStory.it(
	"a completed form submission publishes a notice that offers Undo",
	[formSubmitted("created")],
	function* ({ completeRemove, notice }) {
		yield* completeRemove("created");

		expect(yield* notice("Removed created")).toStrictEqual({ outcome: "", undo: "ready" });
	},
);

noticesStory.it(
	"a form notice's Undo sends the application's payload",
	[formSubmitted("created")],
	function* ({ completeRemove, restoreCalls, undo }) {
		yield* completeRemove("created");

		yield* undo("created");

		expect(yield* restoreCalls()).toStrictEqual([{ expectedVersion: 8, title: "created" }]);
	},
);

noticesStory.it(
	"a removal that completes after bob's session replaced alice's publishes nothing",
	[removalHeldAcrossSessionChange()],
	function* ({ completeRemove, notices }) {
		yield* completeRemove("first");

		expect(yield* notices()).toStrictEqual([]);
	},
);

noticesStory.it(
	"after the session change, bob's own removal publishes its notice",
	[removalHeldAcrossSessionChange()],
	function* ({ completeRemove, notices, remove }) {
		yield* completeRemove("first");
		yield* remove("second");

		yield* completeRemove("second");

		expect(yield* notices()).toStrictEqual(["Removed second"]);
	},
);

noticesStory.it(
	"an editor save publishes its notice through its submission",
	[noticeScreen({ editor: true })],
	function* ({ completeRemove, notices, saveEditor }) {
		yield* saveEditor();

		yield* completeRemove("existing");

		expect(yield* notices()).toStrictEqual(["Saved existing"]);
	},
);

noticesStory.it(
	"an editor's failed refresh publishes its query notice and keeps the shown notes",
	[noticeScreen({ editor: true })],
	function* ({ breakRefresh, notices, rows }) {
		yield* breakRefresh();

		yield* outcomes([
			["notices", () => notices(), ["Editor refresh failed"]],
			["rows", () => rows(), "existing"],
		]);
	},
);
