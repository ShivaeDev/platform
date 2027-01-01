import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { accountData } from "#test-support/accountData.ts";

accountData.it(
	"the migrations create every column that sign-in needs, and an account's export and deletion reach every column that refers to a user",
	[],
	function* ({ signInColumnsMissingFromMigrations, userColumnsMissingFromExportOrDeletion }) {
		yield* outcomes([
			["sign-in columns that no migration creates", signInColumnsMissingFromMigrations, []],
			["user columns that no export or deletion reaches", userColumnsMissingFromExportOrDeletion, []],
		]);
	},
);
