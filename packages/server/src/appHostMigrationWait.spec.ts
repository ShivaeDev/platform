import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import {
	copiedRateLimits,
	initiallyMigrated,
	jobsSchemaMissing,
	migrated,
	migrationHost,
	ranCopiedRateLimits,
	workersOfAnOlderPlatform,
} from "#test/app-host/migrationStory.ts";

migrationHost.it(
	"in check mode a host refuses to start while a migration, the table of the rate limits and the pg-boss schema are missing, and names them",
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
					message: expect.stringMatching(
						/migration 2 \(ready\); component rate limits: .*; component pg-boss:waiting_jobs: .*installed version missing/u,
					),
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
			pendingComponents: [
				{ detail: "the table rate_limit_windows is missing", name: "rate limits" },
				{ detail: expect.stringContaining("installed version missing"), name: "pg-boss:waiting_jobs" },
			],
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
	"a worker host on a database that nobody migrated after an update of Platform gives up after five minutes and names the column that it needs",
	[migrated, workersOfAnOlderPlatform],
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
					annotations: {
						pendingComponents: [{ detail: "the column began_at of waiting_migrations_workers is missing", name: "worker releases" }],
						pendingMigrations: [],
					},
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

migrationHost.it(
	"an app that created the table of the rate limits itself starts with its copied migration and without it, and forgets no attempt",
	[ranCopiedRateLimits],
	function* ({ appDropsItsCopy, countedAttempts, hostStarts, pingHost }) {
		const counted = [{ count: 2, key: "alice" }];
		yield* hostStarts({ mode: "migrate" });
		yield* outcomes([
			["ping with the copy", () => pingHost(), "pong"],
			["counted with the copy", () => countedAttempts(), counted],
		]);

		yield* appDropsItsCopy();
		yield* hostStarts({ mode: "migrate" });

		yield* outcomes([
			["ping without the copy", () => pingHost(), "pong"],
			["counted without the copy", () => countedAttempts(), counted],
		]);
	},
);

migrationHost.it(
	"a new database gets the table of the rate limits when the app still has its copied migration",
	[copiedRateLimits],
	function* ({ countedAttempts, hostStarts, pingHost }) {
		yield* hostStarts({ mode: "migrate" });

		yield* outcomes([
			["ping", () => pingHost(), "pong"],
			["counted", () => countedAttempts(), []],
		]);
	},
);

migrationHost.it("a new database gets the table of the rate limits from the host", [], function* ({ countedAttempts, hostStarts, pingHost }) {
	yield* hostStarts({ mode: "migrate" });

	yield* outcomes([
		["ping", () => pingHost(), "pong"],
		["counted", () => countedAttempts(), []],
	]);
});
