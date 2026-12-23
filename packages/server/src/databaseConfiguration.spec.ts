import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { databaseSetup, testDatabase } from "#test/databaseSetup.ts";

databaseSetup.it.runIf(testDatabase)(
	"preparing databases creates the names configured in their URLs instead of the package name, and prints them",
	[],
	function* ({ connectedDatabases, prepareDatabases, printed }) {
		yield* prepareDatabases();

		yield* outcomes([
			["what the setup prints", () => printed(), ["Databases ready: local_<unique> and specs_<unique>"]],
			["databases", () => connectedDatabases(), { "DATABASE_URL": "local_<unique>", "TEST_DATABASE_URL": "specs_<unique>" }],
		]);
	},
);
