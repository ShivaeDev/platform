import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { application } from "#test/application.ts";
import { databasesPrepared, generatedFilesWritten, generatedWithOwnDatabases } from "#test/traits.ts";

application.it(
	"a minimal app applies its registered migrations to its prepared database, and its tests read both database URLs from .env.local, reach both databases and query PostgreSQL through the app's test layer",
	[generatedWithOwnDatabases("--minimal", "--no-git"), databasesPrepared, generatedFilesWritten],
	function* ({ databaseObservation, migrate, runDatabaseProbe }) {
		expect(yield* migrate()).toBe("passed");

		yield* runDatabaseProbe();

		yield* outcomes([
			[
				"databases the URLs reach",
				() => databaseObservation("databases"),
				{ "DATABASE_URL": [{ name: "{app}_dev" }], "TEST_DATABASE_URL": [{ name: "{app}_test" }] },
			],
			["query through the app's test layer", () => databaseObservation("query"), [{ value: 1 }]],
			[
				"URLs the test reads",
				() => databaseObservation("environment"),
				{
					"DATABASE_URL": "postgresql://postgres:postgres@127.0.0.1:55432/{app}_dev",
					"TEST_DATABASE_URL": "postgresql://postgres:postgres@127.0.0.1:55432/{app}_test",
				},
			],
		]);
	},
	60_000,
);
