import { expect } from "vitest";
import { keyed } from "#test/keyed.ts";
import { reconciliation } from "#test/reconciliation.ts";

reconciliation.it("starting a reconciler and each pass it runs are traced", [], function* ({ start, commit, settled, reconcilerSpans }) {
	yield* start("tasks");
	yield* commit("committed");
	yield* settled("tasks");

	expect(yield* reconcilerSpans("tasks")).toStrictEqual(["Reconciler.run", "Reconciler.pass", "Reconciler.pass"]);
});

keyed.it("keyed work traces its start and each pass", [], function* ({ started, settled, refresh, reconcilerSpans }) {
	yield* started();
	yield* settled();
	yield* refresh();
	yield* settled();

	expect(yield* reconcilerSpans()).toStrictEqual(["Reconciler.each", "Reconciler.pass", "Reconciler.pass"]);
});
