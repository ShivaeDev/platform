import { expect } from "@effect/vitest";
import { outcomes } from "#server/outcomes.ts";
import { activityPage } from "#test/activityPage.ts";

activityPage.it(
	"settling after a save waits for its receipt and not for a live query that another viewer's change runs again",
	[],
	function* ({ click, enter, holdRefresh, refreshStarted, saved, settle, writeElsewhere }) {
		yield* settle();
		yield* holdRefresh();
		yield* writeElsewhere("Another viewer's page");
		yield* refreshStarted();

		yield* enter("input", "Saved page");
		yield* click({ name: "Save", role: "button" });
		yield* settle();

		expect(yield* saved()).toBe("Saved page");
	},
);

activityPage.it("settling waits for a new live query's first result", [], function* ({ click, releaseSecondPage, secondTitle, startSettling }) {
	yield* click({ name: "Open second page", role: "button" });
	const settling = yield* startSettling();

	yield* outcomes([
		["settling", () => settling.state, "waiting"],
		["the second page", () => secondTitle(), "Loading second page"],
	]);

	yield* releaseSecondPage();
	yield* settling.finish;

	expect(yield* secondTitle()).toBe("Second page");
});

activityPage.it(
	"settling after Refresh waits for the late answer and shows the new title",
	[],
	function* ({ click, holdRefresh, refreshStarted, releaseRefresh, retitledUnannounced, settle, startSettling, title }) {
		yield* settle();
		yield* retitledUnannounced("Second edition");
		yield* holdRefresh();

		yield* click({ name: "Refresh", role: "button" });
		yield* refreshStarted();
		const settling = yield* startSettling();
		yield* releaseRefresh();
		yield* settling.finish;

		expect(yield* title()).toBe("Second edition");
	},
);

activityPage.it(
	"a refused call, a cancelled call and a closed screen leave nothing to settle",
	[],
	function* ({ click, closePage, holdRefresh, readMissing, refreshStarted, settle, startRead }) {
		yield* settle();
		expect(yield* readMissing()).toBe("Missing");
		yield* settle();

		yield* holdRefresh();
		const read = yield* startRead();
		yield* refreshStarted();
		yield* read.cancel;
		yield* settle();

		yield* click({ name: "Open second page", role: "button" });
		yield* closePage();
		yield* settle();
	},
);
