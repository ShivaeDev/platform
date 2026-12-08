import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { heldDisconnects, initiallyMigrated, invalidLedger, migrated, migrationHost } from "#test/app-host/migrationStory.ts";
import { pendingJobsSchema } from "#test/app-host/withJobsSchema.ts";

const pendingReady = { pendingComponents: [], pendingMigrations: [{ id: 2, name: "ready" }] };

for (const [ledger, traits] of [
	["missing", []],
	["pending", [initiallyMigrated]],
] as const) {
	migrationHost.it(
		`with a ${ledger} ledger, the host waits without starting the application until another process migrates, then serves requests`,
		traits,
		function* ({ anotherProcessMigrates, applicationLifecycle, bootStep, hostStarts, migrationLogMessages, pingHost, pollIntervalPasses }) {
			yield* hostStarts();
			yield* outcomes([
				["application lifecycle", () => applicationLifecycle(), []],
				["boot step", () => bootStep(), "sleeps 10 ms"],
			]);

			yield* anotherProcessMigrates();
			yield* pollIntervalPasses();

			yield* outcomes([
				["application lifecycle", () => applicationLifecycle(), ["started"]],
				["boot step", () => bootStep(), "ready"],
				["migration logs", () => migrationLogMessages(), ["Waiting for database migrations", "Database migrations current"]],
				["ping", () => pingHost(), "pong"],
			]);
		},
	);
}

migrationHost.it(
	"when the five-minute poll budget expires, the waiting host fails with check mode's migration error, logs the pending migration every 30 seconds until then and never starts the application",
	[initiallyMigrated],
	function* ({ applicationLifecycle, checkStartup, hostStarts, migrationLog, migrationLogMessages, pollBudgetExpires, startupFailure }) {
		const checked = yield* checkStartup();
		yield* hostStarts();

		yield* pollBudgetExpires();

		yield* outcomes([
			["application lifecycle", () => applicationLifecycle(), []],
			[
				"migration logs",
				() => migrationLogMessages(),
				[
					"Waiting for database migrations",
					...Array.from({ length: 10 }, () => "Still waiting for database migrations"),
					"Timed out waiting for database migrations",
				],
			],
			["startup failure", () => startupFailure(), checked],
			["timeout log", () => migrationLog("Timed out waiting for database migrations"), { annotations: pendingReady, level: "Info" }],
		]);
	},
);

migrationHost.it(
	"with a current ledger the host is ready at once, starts the application and logs no migration wait",
	[migrated],
	function* ({ applicationLifecycle, bootStep, hostStarts, migrationLogMessages, pingHost }) {
		yield* hostStarts();

		yield* outcomes([
			["application lifecycle", () => applicationLifecycle(), ["started"]],
			["boot step", () => bootStep(), "ready"],
			["migration logs", () => migrationLogMessages(), []],
			["ping", () => pingHost(), "pong"],
		]);
	},
);

migrationHost.it(
	"an unreadable ledger fails startup at once with its SQL error and never starts the application",
	[invalidLedger],
	function* ({ applicationLifecycle, bootStep, hostStarts }) {
		yield* hostStarts();

		yield* outcomes([
			["application lifecycle", () => applicationLifecycle(), []],
			["boot step", () => bootStep(), "failed with sql error"],
		]);
	},
);

migrationHost.it(
	"interrupting a waiting host closes its pool without waiting for PostgreSQL to acknowledge the disconnects, and never starts the application",
	[heldDisconnects],
	function* ({ applicationLifecycle, hostEnding, hostStarts, openPoolConnections, postgresEndsEveryBackend, theHostIsInterrupted }) {
		yield* hostStarts();
		expect(yield* openPoolConnections()).toBe("2 open connections");
		yield* theHostIsInterrupted();
		yield* postgresEndsEveryBackend();

		yield* outcomes([
			["application lifecycle", () => applicationLifecycle(), []],
			["host ending", () => hostEnding(), "interrupted"],
			["open pool connections", () => openPoolConnections(), "no open connections"],
		]);
	},
);

migrationHost.it(
	"a waiting host repeats its pending ledger IDs and pg-boss component every 30 seconds, independent of polling",
	[pendingJobsSchema],
	function* ({ hostStarts, migrationLog, migrationLogMessages, timePasses }) {
		yield* hostStarts({ pollInterval: "1 second" });
		const waiting = {
			annotations: {
				pendingComponents: [
					{
						detail: expect.stringMatching(/installed version missing, required version \d+$/u),
						name: "pg-boss:waiting_jobs",
					},
				],
				pendingMigrations: [
					{ id: 1, name: "initial" },
					{ id: 2, name: "ready" },
				],
			},
			level: "Info",
		};
		expect(yield* migrationLog("Waiting for database migrations")).toStrictEqual(waiting);

		yield* timePasses("30 seconds");

		yield* outcomes([
			["migration logs", () => migrationLogMessages(), ["Waiting for database migrations", "Still waiting for database migrations"]],
			["progress log", () => migrationLog("Still waiting for database migrations"), waiting],
		]);
	},
);
