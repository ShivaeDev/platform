import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { onGithub } from "#test/onGithub.ts";
import { worker } from "#test/worker.ts";
import {
	cloneOpen,
	databaseMissing,
	exitedWorker,
	failingFixtures,
	noFreeConnection,
	onGithubActions,
	roleOfItsOwn,
	serverStopped,
	serverWaitsForDisk,
	workerOnAnotherHost,
	workerStarted,
} from "#test/workerTraits.ts";

worker.it(
	"fixtures that fail stop the worker with their own error and leave no database",
	[failingFixtures],
	function* ({ databases, databasesSeenByFixtures, startWorker }) {
		expect(yield* startWorker()).toBe("failed with no such customer");

		yield* outcomes([
			["databases while the fixtures ran", () => databasesSeenByFixtures(), "one database"],
			["databases afterwards", () => databases(), "no databases"],
		]);
	},
);

worker.it("a worker that finds no free connection says which limits to look at and what to try", [noFreeConnection], function* ({ startWorker }) {
	expect(yield* startWorker()).toBe(
		"failed with SQLSTATE 53300: PostgreSQL connection limit reached (SQLSTATE 53300): check max_connections and role connection limits. Try vitest run --maxWorkers=4, reduce the suite's maxConnections, or increase the server's connection budget.",
	);
});

worker.it("a worker without its test database says so first and names the command that creates it", [databaseMissing], function* ({ startWorker }) {
	expect(yield* startWorker()).toBe(
		'failed with SQLSTATE 3D000: The test database is missing: database "notes_test" does not exist. Prepare it with your app\'s setup command, which is `pnpm db:setup` in an app made by create-app.',
	);
});

worker.it("a worker without a PostgreSQL server says so first and names the command that starts one", [serverStopped], function* ({ startWorker }) {
	expect(yield* startWorker()).toMatch(
		/No PostgreSQL server answers for the tests: connect ECONNREFUSED .*\. Prepare it with your app's setup command, which is `pnpm db:setup`/u,
	);
});

worker.it(
	"a starting worker drops what an exited worker left, but nothing of a worker that still runs or that runs on another host",
	[workerStarted, cloneOpen, exitedWorker, workerOnAnotherHost],
	function* ({ cloneDatabase, exitedWorkersDatabase, otherHostsDatabase, startAnotherWorker }) {
		expect(yield* exitedWorkersDatabase()).toBe("exists");

		yield* startAnotherWorker();

		yield* outcomes([
			["the exited worker's database", () => exitedWorkersDatabase(), "dropped"],
			["the running worker's clone", () => cloneDatabase(), "exists"],
			["the other host's database", () => otherHostsDatabase(), "exists"],
		]);
	},
);

worker.it(
	"a worker starts beside leftovers that its role may not drop",
	[roleOfItsOwn, exitedWorker],
	function* ({ exitedWorkersDatabase, startWorker }) {
		yield* outcomes([
			["starting", () => startWorker(), "succeeded"],
			["the exited worker's database", () => exitedWorkersDatabase(), "exists"],
		]);
	},
);

worker.it.runIf(onGithub)(
	"a worker in a GitHub Actions job makes the server stop waiting for the disk",
	[onGithubActions, serverWaitsForDisk],
	function* ({ diskSettingsOnceApplied, startWorker }) {
		yield* outcomes([
			["starting", () => startWorker(), "succeeded"],
			["the server's settings", () => diskSettingsOnceApplied(), ["fsync=off", "full_page_writes=off", "synchronous_commit=off"]],
		]);
	},
);
