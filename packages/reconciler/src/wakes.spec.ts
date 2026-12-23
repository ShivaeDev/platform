import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { reconciliation } from "#test/reconciliation.ts";

reconciliation.it(
	"a change during the first read is already subscribed and schedules a fresh pass",
	[],
	function* ({ startReading, commit, releaseRead, settled, passes }) {
		yield* startReading("tasks");

		yield* commit("current");
		yield* releaseRead("tasks");
		yield* settled("tasks");
		yield* settled("tasks");

		expect(yield* passes("tasks")).toStrictEqual([["initial"], ["current"]]);
	},
);

reconciliation.it(
	"a rolled-back change and a day without changes wake nothing, and a committed change wakes one pass that reads it",
	[],
	function* ({ start, rollback, commit, advance, settled, passes, queries }) {
		yield* start("tasks");

		yield* rollback("discarded");
		yield* advance("1 day");
		expect(yield* queries("tasks")).toStrictEqual([["initial"]]);

		yield* commit("committed");
		yield* settled("tasks");

		yield* outcomes([
			["actions", () => passes("tasks"), [["initial"], ["committed"]]],
			["query snapshots", () => queries("tasks"), [["initial"], ["committed"]]],
		]);
	},
);

reconciliation.it(
	"a running pass shows in the state, and changes during it merge into one more pass reading current state",
	[],
	function* ({ startBlocked, commit, release, settled, state, passes, queries }) {
		yield* startBlocked("tasks");
		expect(yield* state("tasks")).toStrictEqual({ status: "running" });

		yield* commit("first");
		yield* commit("latest");
		yield* release("tasks");
		yield* settled("tasks");
		yield* settled("tasks");

		yield* outcomes([
			["actions", () => passes("tasks"), [["initial"], ["latest"]]],
			["query snapshots", () => queries("tasks"), [["initial"], ["latest"]]],
		]);
	},
);

reconciliation.it(
	"a due time wakes a pass without a data change, and a new due time replaces the previous one",
	[],
	function* ({ start, dueIn, settled, advance, state, queries }) {
		yield* start("tasks");
		yield* dueIn(1000);
		yield* settled("tasks");
		yield* dueIn(2000);
		yield* settled("tasks");
		expect(yield* state("tasks")).toStrictEqual({ nextDue: 2000, status: "waiting" });

		yield* advance("1 second");
		expect(yield* queries("tasks")).toStrictEqual([["initial"], ["initial"], ["initial"]]);
		yield* advance("1 second");
		yield* settled("tasks");

		yield* outcomes([
			["query snapshots", () => queries("tasks"), [["initial"], ["initial"], ["initial"], ["initial"]]],
			["waiting state", () => state("tasks"), { nextDue: undefined, status: "waiting" }],
		]);
	},
);

reconciliation.it("removing a due time cancels the armed timer", [], function* ({ start, dueIn, clearDue, settled, advance, queries }) {
	yield* start("tasks");
	yield* dueIn(1000);
	yield* settled("tasks");

	yield* clearDue();
	yield* settled("tasks");
	yield* advance("1 day");

	expect(yield* queries("tasks")).toStrictEqual([["initial"], ["initial"], ["initial"]]);
});
