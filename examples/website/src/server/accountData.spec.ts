import { expect } from "vitest";
import { accountData } from "#test-support/accountData.ts";

accountData.it(
	"the export and the deletion of an account reach every column that refers to a user",
	[],
	function* ({ userColumnsMissingFromExportOrDeletion }) {
		expect(yield* userColumnsMissingFromExportOrDeletion()).toStrictEqual([]);
	},
);
