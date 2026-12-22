import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { applied, migrationRuns } from "#test/migrationRuns.ts";

migrationRuns.it(
	"components run after the migrations are committed and before the release is recorded, also when no migration is new",
	[],
	function* ({ dropOrderIndex, migrate, pendingWork, recordedRelease, releasesSeenByComponents }) {
		const components = ["order index", "release watcher"] as const;

		yield* outcomes([
			["a deploy that builds an index concurrently", () => migrate(["1_create_orders"], { components, release: "first" }), [[1, "create_orders"]]],
			["release during the components", () => releasesSeenByComponents(), ["none"]],
			["release after them", () => recordedRelease(), "first"],
		]);

		yield* dropOrderIndex();
		yield* outcomes([
			[
				"pending work",
				() => pendingWork(["1_create_orders"], { components }),
				{ components: [{ detail: "index missing", name: "order index" }], migrations: [] },
			],
			["the next deploy", () => migrate(["1_create_orders"], { components }), []],
			["pending work after it", () => pendingWork(["1_create_orders"], { components }), { components: [], migrations: [] }],
		]);
	},
);

migrationRuns.it(
	"a failed component is logged by name and keeps the old release, and an older release can be deployed again",
	[applied(["1_create_orders"], { release: "first" })],
	function* ({ assertReady, ledger, loggedErrors, migrate, recordedRelease }) {
		const migrations = ["1_create_orders", "2_add_order_two"] as const;

		yield* outcomes([
			["the deploy", () => migrate(migrations, { components: ["failing jobs storage"], release: "second" }), "failed with jobs storage unavailable"],
			["log", () => loggedErrors(), ["Schema component failing jobs storage failed. Error: jobs storage unavailable"]],
			["release", () => recordedRelease(), "first"],
			[
				"ledger",
				() => ledger(),
				[
					[1, "create_orders"],
					[2, "add_order_two"],
				],
			],
			[
				"a server of the new release",
				() => assertReady(migrations, { release: "second" }),
				"failed with a bad migration state: Database migrations are not current: component database release: Expected release second; recorded first. Run the deployment migration command.",
			],
		]);

		yield* migrate(migrations, { release: "second" });
		expect(yield* recordedRelease()).toBe("second");
		yield* migrate(migrations, { release: "first" });
		expect(yield* recordedRelease()).toBe("first");
	},
);

migrationRuns.it(
	"components of two servers never run at the same time, and a server that will not wait gives up",
	[],
	function* ({
		competingRunnerWaitsOnLedger,
		componentEvents,
		finishCompetingRunner,
		lockTimeouts,
		migrate,
		orders,
		resumePausedRunner,
		startCompetingRunner,
		startRunnerPausedInComponent,
	}) {
		yield* startRunnerPausedInComponent(["1_create_orders"], { release: "first" });
		expect(yield* migrate(["1_create_orders"], { lockTimeout: "100 millis", release: "second" })).toBe("failed with a lock timeout (SQLSTATE 55P03)");

		yield* startCompetingRunner(["1_create_orders", "2_add_printer_paper"], { components: ["component observer"], release: "second" });
		yield* competingRunnerWaitsOnLedger();
		yield* outcomes([
			["components so far", () => componentEvents(), ["pause entered"]],
			["orders so far", () => orders(), []],
		]);

		yield* resumePausedRunner();
		yield* finishCompetingRunner();

		yield* outcomes([
			["components", () => componentEvents(), ["pause entered", "pause resumed", "observer ran"]],
			["orders", () => orders(), ["Printer paper"]],
			["how long the application waits for a lock afterwards", () => lockTimeouts(), ["0"]],
		]);
	},
);

migrationRuns.it(
	"a deploy that started earlier cannot replace the release of a newer one",
	[],
	function* ({ migrate, recordedRelease, resumePausedRunner, startRunnerWithPausedLoader }) {
		yield* startRunnerWithPausedLoader(["1_record_first"], { release: "older" });
		yield* migrate(["1_record_first"], { release: "newer" });
		yield* resumePausedRunner();

		expect(yield* recordedRelease()).toBe("newer");
	},
);

migrationRuns.it(
	"a deploy interrupted in a component frees the lock and records no release",
	[],
	function* ({ interruptPausedRunner, migrate, recordedRelease, startRunnerPausedInComponent }) {
		yield* startRunnerPausedInComponent(["1_record_first"], { release: "interrupted" });
		yield* interruptPausedRunner();

		yield* outcomes([
			["release", () => recordedRelease(), "none"],
			["the next deploy", () => migrate(["1_record_first"], { lockTimeout: "100 millis", release: "completed" }), []],
			["release after it", () => recordedRelease(), "completed"],
		]);
	},
);
