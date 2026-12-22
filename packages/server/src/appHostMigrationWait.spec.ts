import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { initiallyMigrated, jobsSchemaMissing, migrated, migrationHost } from "#test/app-host/migrationStory.ts";

migrationHost.it(
	"in check mode a host refuses to start while a migration and the pg-boss schema are missing, and names both",
	[initiallyMigrated, jobsSchemaMissing],
	function* ({ applicationLifecycle, hostEnding, hostStarts }) {
		yield* hostStarts({ mode: "check" });

		yield* outcomes([
			["application lifecycle", () => applicationLifecycle(), []],
			[
				"host ending",
				() => hostEnding(),
				{
					error: "migration error",
					message: expect.stringMatching(/migration 2 \(ready\); component pg-boss:waiting_jobs: .*installed version missing/u),
				},
			],
		]);
	},
);

migrationHost.it(
	"in wait mode a host logs what is missing, again every 30 seconds, and serves once another process has migrated",
	[initiallyMigrated, jobsSchemaMissing],
	function* ({ anotherProcessMigrates, applicationLifecycle, hostStarts, lastMigrationLog, migrationLogs, pingHost, pollingEnds, timePasses }) {
		const pending = {
			pendingComponents: [{ detail: expect.stringContaining("installed version missing"), name: "pg-boss:waiting_jobs" }],
			pendingMigrations: [{ id: 2, name: "ready" }],
		};
		yield* hostStarts();
		yield* timePasses("30 seconds");
		yield* outcomes([
			["application lifecycle", () => applicationLifecycle(), []],
			[
				"migration logs",
				() => migrationLogs(),
				[
					{ annotations: pending, message: "Waiting for database migrations" },
					{ annotations: pending, message: "Still waiting for database migrations" },
				],
			],
		]);

		yield* anotherProcessMigrates();
		yield* pollingEnds();

		yield* outcomes([
			["application lifecycle", () => applicationLifecycle(), ["started"]],
			["last migration log", () => lastMigrationLog(), { message: "Database migrations current" }],
			["ping", () => pingHost(), "pong"],
		]);
	},
);

migrationHost.it(
	"a host that waits for a release nobody records gives up after five minutes and logs that release",
	[migrated],
	function* ({ applicationLifecycle, hostEnding, hostStarts, lastMigrationLog, pollingEnds, timePasses }) {
		yield* hostStarts({ release: "next" });

		yield* timePasses("5 minutes");
		yield* pollingEnds();

		yield* outcomes([
			["application lifecycle", () => applicationLifecycle(), []],
			["host ending", () => hostEnding(), { error: "migration error" }],
			[
				"last migration log",
				() => lastMigrationLog(),
				{
					annotations: { pendingComponents: [{ detail: "Expected release next; recorded none", name: "database release" }], pendingMigrations: [] },
					message: "Timed out waiting for database migrations",
				},
			],
		]);
	},
);

migrationHost.it(
	"a waiting host whose database is current serves at once and logs no wait",
	[migrated],
	function* ({ hostStarts, migrationLogs, pingHost }) {
		yield* hostStarts();

		yield* outcomes([
			["ping", () => pingHost(), "pong"],
			["migration logs", () => migrationLogs(), []],
		]);
	},
);
