import { expect } from "vitest";
import { pool } from "#test/pool.ts";

pool.it("the trace of a query names the database that it asked", [], function* ({ databaseAskedAndTraced }) {
	const { asked, traced } = yield* databaseAskedAndTraced();

	expect(traced).toStrictEqual([asked]);
});
