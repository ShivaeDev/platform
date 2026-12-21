import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { feedbackFirstReadCrashed, feedbackRefreshing, feedbackWaitingInTwoPanels } from "#test/queryFeedbackTraits.ts";
import { queryStories } from "#test/queryStories.ts";

const CRASHED = "Something went wrong. Try again. Retry";

queryStories.it(
	"a first read that crashes shows the default wording with Retry in place, keeps the draft beside it, reaches no error boundary and is reported once",
	[feedbackFirstReadCrashed()],
	function* ({ alert, crash, elements, errorReports, field, loading }) {
		yield* outcomes([
			["alert", () => alert(), CRASHED],
			["loading", () => loading(), "none"],
			["error boundary", () => crash(), "none"],
			["shell draft", () => field("shell"), "Shell draft"],
			["shell element", () => Effect.map(elements(), ({ shell }) => shell), "original"],
			["reports", () => errorReports(), ["Broken query"]],
		]);
	},
);

queryStories.it(
	"a refresh that crashes keeps the answer, its content element and the unsaved input beside the failure",
	[feedbackRefreshing()],
	function* ({ alert, die, elements, errorReports, field, shownAnswer }) {
		yield* die("refresh", new Error("Broken refresh"));

		yield* outcomes([
			["alert", () => alert(), CRASHED],
			["answer", () => shownAnswer(), "Last success"],
			["content element", () => Effect.map(elements(), ({ content }) => content), "original"],
			["unsaved input", () => field("local"), "Unsaved input"],
			["reports", () => errorReports(), ["Broken refresh"]],
		]);
	},
);

queryStories.it(
	"Retry after a crash reads again without a second report while it waits, and the answer replaces the failure",
	[feedbackFirstReadCrashed()],
	function* ({ alert, answer, clickRetry, errorReports, field, loading, shownAnswer }) {
		yield* clickRetry();
		yield* outcomes([
			["loading", () => loading(), "Loading"],
			["reports", () => errorReports(), ["Broken query"]],
		]);

		yield* answer("retry", "Ready");

		yield* outcomes([
			["alert", () => alert(), "none"],
			["answer", () => shownAnswer(), "Ready"],
			["shell draft", () => field("shell"), "Shell draft"],
		]);
	},
);

queryStories.it(
	"a retry that crashes again with the very same cause shows the failure again and is reported again",
	[feedbackFirstReadCrashed()],
	function* ({ alert, clickRetry, dieAgain, errorReports }) {
		yield* clickRetry();

		yield* dieAgain("retry");

		yield* outcomes([
			["alert", () => alert(), CRASHED],
			["reports", () => errorReports(), ["Broken query", "Broken query"]],
		]);
	},
);

queryStories.it("a crashed read that two panels show is reported once", [feedbackWaitingInTwoPanels()], function* ({ die, errorReports }) {
	yield* die("first", new Error("Broken shared query"));

	expect(yield* errorReports()).toStrictEqual(["Broken shared query"]);
});

queryStories.it(
	"a query that crashes the same way again without Retry is reported again only after it has answered",
	[feedbackFirstReadCrashed()],
	function* ({ answer, die, errorReports, refresh }) {
		yield* refresh("second");
		yield* die("second", new Error("Broken query"));
		expect(yield* errorReports()).toStrictEqual(["Broken query"]);

		yield* refresh("third");
		yield* answer("third", "Ready");
		yield* refresh("fourth");
		yield* die("fourth", new Error("Broken query"));

		expect(yield* errorReports()).toStrictEqual(["Broken query", "Broken query"]);
	},
);
