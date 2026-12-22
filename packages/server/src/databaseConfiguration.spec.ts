import { expect } from "vitest";
import { databaseSetup, testDatabase } from "#test/databaseSetup.ts";

databaseSetup.it.runIf(testDatabase)(
	"preparing databases creates the names configured in their URLs instead of the package name",
	[],
	function* ({ connectedDatabases, prepareDatabases }) {
		yield* prepareDatabases();

		expect(yield* connectedDatabases()).toStrictEqual({ "DATABASE_URL": "local_<unique>", "TEST_DATABASE_URL": "specs_<unique>" });
	},
);
