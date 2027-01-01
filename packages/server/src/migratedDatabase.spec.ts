import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { deployedDatabase, migratedInPart, ranItsCopy, workersOfAnOlderPlatform } from "#test/deployedApp.ts";

deployedDatabase.it(
	"a web server refuses to start on a database that misses a migration, the rate limits, the workers and the jobs, and names them all",
	[migratedInPart],
	function* ({ opened, webStarts }) {
		yield* outcomes([
			[
				"what it says",
				() => webStarts(),
				expect.stringMatching(/migration 2 \(titles\); component rate limits: .*; component pg-boss:pgboss: .*installed version missing/u),
			],
			["the app", () => opened(), []],
		]);
	},
);

deployedDatabase.it(
	"a worker logs what its database misses, again after 30 seconds, and starts once a deployment has migrated it, and the next worker does not wait",
	[migratedInPart],
	function* ({ logs, migrates, opened, timePasses, workerEnds, workerRestarts, workerWaits }) {
		const missing = {
			pendingComponents: expect.arrayContaining([{ detail: "the table rate_limit_windows is missing", name: "rate limits" }]),
			pendingMigrations: [{ id: 2, name: "titles" }],
		};
		yield* workerWaits();
		yield* timePasses("30 seconds");
		yield* outcomes([
			["the app", () => opened(), []],
			[
				"log",
				() => logs({ message: "aiting for database migrations" }),
				[
					{ annotations: missing, message: "Waiting for database migrations" },
					{ annotations: missing, message: "Still waiting for database migrations" },
				],
			],
		]);

		yield* migrates();
		expect(yield* workerEnds()).toBe("started");
		yield* workerRestarts();

		yield* outcomes([
			["the app", () => opened(), ["the app opened", "the app opened"]],
			["times it was behind", () => logs({ message: "Waiting for database migrations" }), [{ level: "Info" }]],
			["times it caught up", () => logs({ message: "Database migrations current" }), [{ level: "Info" }]],
		]);
	},
);

deployedDatabase.it(
	"a worker on a database that nobody migrated after an update of Platform gives up after five minutes and names the column that it needs",
	[workersOfAnOlderPlatform],
	function* ({ logs, opened, timePasses, workerEnds, workerWaits }) {
		yield* workerWaits();
		yield* timePasses("5 minutes");

		const detail = "the column began_at of effect_sql_migrations_workers is missing";
		yield* outcomes([
			["what it says", () => workerEnds(), expect.stringContaining(detail)],
			["the app", () => opened(), []],
			[
				"log",
				() => logs({ message: "Timed out waiting for database migrations" }),
				[{ annotations: { pendingComponents: [{ detail, name: "worker releases" }], pendingMigrations: [] } }],
			],
		]);
	},
);

deployedDatabase.it(
	"an app that created the table of the rate limits itself migrates with its copy and without it, and forgets no attempt",
	[ranItsCopy],
	function* ({ countedAttempts, migrates, webStarts }) {
		yield* migrates("with its copy of the rate limits");
		yield* migrates("without a copy");

		yield* outcomes([
			["attempts", () => countedAttempts(), [{ count: 2, key: "alice" }]],
			["the web server", () => webStarts(), "started"],
		]);
	},
);

deployedDatabase.it(
	"an app that still has its copy creates the table of the rate limits in a new database",
	[],
	function* ({ countedAttempts, migrates }) {
		yield* migrates("with its copy of the rate limits");

		expect(yield* countedAttempts()).toStrictEqual([]);
	},
);

deployedDatabase.it(
	"the demo data of an empty database is made after its migration, with a service of one of the app's modules",
	[],
	function* ({ seeds, titles }) {
		yield* seeds();

		expect(yield* titles()).toStrictEqual([{ title: "Buy milk" }]);
	},
);
