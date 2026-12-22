import { expect } from "vitest";
import { nameTransforms } from "#test/nameTransforms.ts";

nameTransforms.it("an isolated block reads the column run_id as runId, as the app does", [], function* ({ rowsOfRun }) {
	expect(yield* rowsOfRun("seed")).toStrictEqual([{ id: 1, runId: "seed" }]);
});
