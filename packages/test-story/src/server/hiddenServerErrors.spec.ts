import { expect } from "vitest";
import { LOGGED_ERROR_STORIES } from "#test/failureReport.ts";
import { storyRunner } from "#test/storyRunner.ts";

storyRunner.it(
	"when a server tells its caller only that something went wrong, the failed story prints the logged error, and the next story does not",
	[],
	function* ({ outcome, run }) {
		yield* run("loggedErrorStories");

		const failure = yield* outcome("Shop Story: tells the customer only that something went wrong");
		expect(failure).toContain("Errors logged during the story:\nSale failed: EmptyShelf: the shelf has no cake\n    at ");
		expect(failure).toContain(`at Shop.shelves (${LOGGED_ERROR_STORIES}:`);
		expect(yield* outcome("Shop Story: fails without an error of the server")).not.toContain("Errors logged");
	},
);
