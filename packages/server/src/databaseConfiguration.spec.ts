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

databaseSetup.it.runIf(testDatabase)(
	"with --fresh the development database is empty again and the test database keeps its tables",
	[],
	function* ({ emptiesDatabase, prepareDatabases, printed, savesNotes, tables }) {
		yield* prepareDatabases();
		yield* savesNotes();

		yield* emptiesDatabase();

		yield* outcomes([
			["tables", () => tables(), { "DATABASE_URL": "", "TEST_DATABASE_URL": "notes" }],
			[
				"what the setup prints",
				() => printed(),
				[
					"Databases ready: local_<unique> and specs_<unique>",
					"Emptying the development database local_<unique>",
					"local_<unique> is empty. Run pnpm migrate and then pnpm db:seed to bring the demo data back.",
					"Databases ready: local_<unique> and specs_<unique>",
				],
			],
		]);
	},
);

databaseSetup.it.runIf(testDatabase)(
	"with --fresh a database on another machine is refused, and nothing is emptied",
	[],
	function* ({ emptiesDatabaseWith, prepareDatabases, savesNotes, tables }) {
		yield* prepareDatabases();
		yield* savesNotes();

		yield* outcomes([
			["development", () => emptiesDatabaseWith("DATABASE_URL", "db.example.com"), "Use a local database on 127.0.0.1:55432 named local_<unique>."],
			["tests", () => emptiesDatabaseWith("TEST_DATABASE_URL", "db.example.com"), "Use a local database on 127.0.0.1:55432 named specs_<unique>."],
			["tables", () => tables(), { "DATABASE_URL": "notes", "TEST_DATABASE_URL": "notes" }],
		]);
	},
);

databaseSetup.it.runIf(testDatabase)(
	"with --fresh a database that the running app uses is kept, and the message says to stop the app first",
	[],
	function* ({ appRuns, emptiesDatabaseInUse, prepareDatabases, savesNotes, tables }) {
		yield* prepareDatabases();
		yield* savesNotes();
		yield* appRuns();

		yield* outcomes([
			[
				"refusal",
				() => emptiesDatabaseInUse(),
				"The database local_<unique> is in use, so nothing was deleted. Stop pnpm dev and every other program that is connected to it, then run this again.",
			],
			["tables", () => tables(), { "DATABASE_URL": "notes", "TEST_DATABASE_URL": "notes" }],
		]);
	},
);
