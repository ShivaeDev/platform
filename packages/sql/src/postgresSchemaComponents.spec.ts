import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { applied, migrationRuns } from "#test/migrationRuns.ts";

migrationRuns.it(
	"a component that needs its own connection runs once the migrations are committed, also when no migration is new",
	[],
	function* ({ dropOrderIndex, migrate, pendingWork }) {
		const components = ["order index"] as const;

		expect(yield* migrate(["1_create_orders"], { components })).toStrictEqual([[1, "create_orders"]]);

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
	"a failed component is logged by name, and the migrations before it stay applied",
	[applied(["1_create_orders"])],
	function* ({ ledger, loggedErrors, migrate }) {
		const migrations = ["1_create_orders", "2_add_order_two"] as const;

		yield* outcomes([
			["the deploy", () => migrate(migrations, { components: ["failing jobs storage"] }), "failed with jobs storage unavailable"],
			["log", () => loggedErrors(), ["Schema component failing jobs storage failed. Error: jobs storage unavailable"]],
			[
				"ledger",
				() => ledger(),
				[
					[1, "create_orders"],
					[2, "add_order_two"],
				],
			],
		]);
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
		yield* startRunnerPausedInComponent(["1_create_orders"]);
		expect(yield* migrate(["1_create_orders"], { lockTimeout: "100 millis" })).toBe("failed with a lock timeout (SQLSTATE 55P03)");

		yield* startCompetingRunner(["1_create_orders", "2_add_printer_paper"], { components: ["component observer"] });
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
	"a deploy interrupted in a component frees the lock",
	[],
	function* ({ interruptPausedRunner, migrate, startRunnerPausedInComponent }) {
		yield* startRunnerPausedInComponent(["1_record_first"]);
		yield* interruptPausedRunner();

		expect(yield* migrate(["1_record_first"], { lockTimeout: "100 millis" })).toStrictEqual([]);
	},
);
