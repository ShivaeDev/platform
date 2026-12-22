import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { accountData } from "#test-support/accountData.ts";

accountData.it(
	"the migrations create every column that sign-in needs, and an account's export and deletion reach every column that names a person",
	[],
	function* ({ columnsNoMigrationCreates, columnsNoDeletionReaches }) {
		const missing = yield* columnsNoMigrationCreates();

		expect(missing).toStrictEqual([]);
		yield* outcomes([["columns that no export or deletion reaches", () => columnsNoDeletionReaches(), []]]);
	},
);
