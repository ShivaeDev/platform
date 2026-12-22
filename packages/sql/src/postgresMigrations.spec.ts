import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { applied, migrationRuns } from "#test/migrationRuns.ts";

const NOT_CURRENT = "failed with a bad migration state: Database migrations are not current";

migrationRuns.it(
	"a deploy runs only the new migrations, in the order of their numbers, and a second deploy runs none",
	[applied(["1_create_orders"])],
	function* ({ bodiesRun, migrate, orders }) {
		yield* outcomes([
			[
				"the deploy",
				() => migrate(["3_append_three", "1_create_orders", "2_add_order_two"]),
				[
					[2, "add_order_two"],
					[3, "append_three"],
				],
			],
			["the same deploy again", () => migrate(["1_create_orders", "2_add_order_two", "3_append_three"]), []],
			["bodies run", () => bodiesRun(), ["add_order_two", "append_three"]],
			["orders", () => orders(), ["two-three"]],
		]);
	},
);

migrationRuns.it("a failed migration leaves nothing of its whole deploy", [], function* ({ existingTables, ledger, migrate, orders }) {
	const failed = 'failed with a failed migration: Migration "3_add_printer_paper" failed, caused by a unique violation (SQLSTATE 23505)';

	yield* outcomes([
		["a first deploy that fails", () => migrate(["1_create_orders", "2_create_audit_and_add_printer_paper", "3_add_printer_paper"]), failed],
		["tables", () => existingTables(), []],
		["a deploy that works", () => migrate(["1_create_orders"]), [[1, "create_orders"]]],
		["the failing one again", () => migrate(["1_create_orders", "2_create_audit_and_add_printer_paper", "3_add_printer_paper"]), failed],
		["tables", () => existingTables(), ["ledger", "orders"]],
		["ledger", () => ledger(), [[1, "create_orders"]]],
		["orders", () => orders(), []],
	]);
});

migrationRuns.it(
	"a migration that was merged below the latest applied one is refused by its number",
	[applied(["1_create_orders", "3_add_order_three"])],
	function* ({ migrate, orders }) {
		yield* outcomes([
			[
				"the deploy",
				() => migrate(["1_create_orders", "2_add_order_two", "3_add_order_three", "4_add_order_four"]),
				"failed with a bad migration state: Migrations missing from the ledger at or below latest applied id 3: 2",
			],
			["orders", () => orders(), ["three"]],
		]);
	},
);

migrationRuns.it(
	"two migrations that took the same number are told apart before anything runs",
	[applied(["1_create_orders", "2_add_order_two", "3_add_order_three"], { release: "first" })],
	function* ({ assertReady, bodiesRun, componentEvents, migrate, recordedRelease }) {
		const renumbered = ["1_create_orders", "2_add_printer_paper", "3_add_order_three", "4_add_order_two"] as const;

		yield* outcomes([
			[
				"the deploy",
				() => migrate(renumbered, { components: ["component observer"], release: "second" }),
				'failed with a bad migration state: Migration 2 is recorded as "add_order_two" but loaded as "add_printer_paper"',
			],
			["bodies run", () => bodiesRun(), []],
			["components run", () => componentEvents(), []],
			["release", () => recordedRelease(), "first"],
			[
				"a server that starts",
				() => assertReady(renumbered),
				`${NOT_CURRENT}: migration 2 (add_printer_paper); migration 4 (add_order_two). Run the deployment migration command.`,
			],
		]);
	},
);

migrationRuns.it(
	"a server of the previous version may still start after a deploy",
	[applied(["1_create_orders", "2_add_order_two", "3_add_order_three"])],
	function* ({ assertReady, migrate }) {
		yield* outcomes([
			["it checks the database", () => assertReady(["1_create_orders", "2_add_order_two"]), "ready"],
			["it migrates", () => migrate(["1_create_orders", "2_add_order_two"]), []],
		]);
	},
);

migrationRuns.it(
	"of two servers that deploy at once, one migrates and the other waits for it",
	[],
	function* ({ orders, runnersRaceForTheLedger, runs }) {
		yield* runnersRaceForTheLedger(2, ["1_create_orders", "2_add_printer_paper"]);

		yield* outcomes([
			[
				"runs, most applied first",
				() => runs(),
				[
					[
						[1, "create_orders"],
						[2, "add_printer_paper"],
					],
					[],
				],
			],
			["orders", () => orders(), ["Printer paper"]],
		]);
	},
);

migrationRuns.it(
	"a deploy stops waiting for another one at its lock timeout, and the other one finishes",
	[],
	function* ({ migrate, orders, resumePausedRunner, startPausedRunner }) {
		yield* startPausedRunner(["1_create_orders", "2_pause_then_add_printer_paper"], { lockTimeout: "Infinity" });

		expect(yield* migrate(["1_create_orders"], { lockTimeout: "100 millis" })).toBe("failed with a lock timeout (SQLSTATE 55P03)");

		yield* resumePausedRunner();
		expect(yield* orders()).toStrictEqual(["Printer paper"]);
	},
);

migrationRuns.it(
	"a readiness check names all pending work and changes nothing",
	[],
	function* ({ assertReady, bodiesRun, existingTables, migrate, pendingWork }) {
		const migrations = ["1_create_orders", "2_add_order_two"] as const;
		const options = { components: ["order index"], release: "first" } as const;

		yield* outcomes([
			[
				"the check",
				() => assertReady(migrations, options),
				`${NOT_CURRENT}: migration 1 (create_orders); migration 2 (add_order_two); component order index: index missing; component database release: Expected release first; recorded none. Run the deployment migration command.`,
			],
			[
				"the pending work as data",
				() => pendingWork(migrations, options),
				{
					components: [
						{ detail: "index missing", name: "order index" },
						{ detail: "Expected release first; recorded none", name: "database release" },
					],
					migrations: [
						{ id: 1, name: "create_orders" },
						{ id: 2, name: "add_order_two" },
					],
				},
			],
			["bodies run", () => bodiesRun(), []],
			["tables", () => existingTables(), []],
		]);

		yield* migrate(migrations, options);
		expect(yield* assertReady(migrations, options)).toBe("ready");
	},
);

migrationRuns.it("one connection is enough for a deploy of numbered migrations", [], function* ({ migrateWithOneConnection, orders }) {
	yield* migrateWithOneConnection(["1_create_orders", "2_add_printer_paper"]);

	expect(yield* orders()).toStrictEqual(["Printer paper"]);
});
