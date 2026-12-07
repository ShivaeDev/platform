import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { applied, migrationRuns } from "#test/migrationRuns.ts";

migrationRuns.it(
	"a script migration applies its three statements as one, with quotes, dollar quotes and a bare select in its text",
	[],
	function* ({ ledger, migrate, orders, runs }) {
		yield* migrate(["1_script_orders"]);

		yield* outcomes([
			["ledger", () => ledger(), [[1, "script_orders"]]],
			["orders", () => orders(), ["Printer's $$paper$$"]],
			["runs", () => runs(), [[[1, "script_orders"]]]],
		]);
	},
);

migrationRuns.it(
	"a script migration whose second statement fails leaves its first statement unapplied and records nothing in the ledger",
	[applied(["1_create_orders"])],
	function* ({ existingTables, ledger, migrate, runs }) {
		yield* migrate(["1_create_orders", "2_script_failing_second"]);

		yield* outcomes([
			["existing tables", () => existingTables(), ["ledger", "orders"]],
			["ledger", () => ledger(), [[1, "create_orders"]]],
			[
				"runs",
				() => runs(),
				['failed with a failed migration: Migration "2_script_failing_second" failed, caused by a SQL syntax error (SQLSTATE 42703)'],
			],
		]);
	},
);
