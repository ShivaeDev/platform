import { Effect } from "effect";
import { expect } from "vitest";
import { heldLock } from "@shivaedev/test-sql/server/heldLock.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { assertPostgresMigrations } from "#assertPostgresMigrations.ts";
import { pendingPostgresMigrations } from "#pendingPostgresMigrations.ts";
import { deploys, loaderOf } from "#test/deploys.ts";
import { elsewhere } from "#test/elsewhere.ts";
import { attempt } from "#test/outcome.ts";

const NOT_CURRENT = "failed with bad state migration: Database migrations are not current";
const CREATE = { "1_create_orders": "create table orders (name text primary key)" };
const TWO = { "2_add_two": "insert into orders values ('two')" };
const THREE = { "3_add_three": "insert into orders values ('three')" };

deploys.it("a deploy runs only the new migrations, in the order of their numbers, and a second deploy runs none", [], function* ({ deploy, sql }) {
	const append = { "3_append_three": "update orders set name = name || '-three'" };

	yield* outcomes([
		["the first deploy", () => deploy(CREATE), ["1_create_orders"]],
		["the next", () => deploy({ ...append, ...CREATE, ...TWO }), ["2_add_two", "3_append_three"]],
		["the same again", () => deploy({ ...append, ...CREATE, ...TWO }), []],
		["orders", () => sql`select name from orders`, [{ name: "two-three" }]],
	]);
});

deploys.it("a failed migration leaves nothing of its whole deploy", [], function* ({ deploy, sql }) {
	const failing = { ...CREATE, "2_audit": "create table audit (); insert into orders values ('two')", "3_two_again": TWO["2_add_two"] };
	const failed = 'failed with failed migration: Migration "3_two_again" failed, caused by unique violation (SQLSTATE 23505)';
	const tables = sql`select relname as name from pg_stat_user_tables order by relname`;

	yield* outcomes([
		["a first deploy that fails", () => deploy(failing), failed],
		["tables", () => tables, []],
		["a deploy that works", () => deploy(CREATE), ["1_create_orders"]],
		["the failing one again", () => deploy(failing), failed],
		["tables", () => tables, [{ name: "effect_sql_migrations" }, { name: "orders" }]],
		["ledger", () => sql`select migration_id as id, name from effect_sql_migrations`, [{ id: 1, name: "create_orders" }]],
		["orders", () => sql`select name from orders`, []],
	]);
});

deploys.it("a migration that was merged below the latest applied one is refused by its number", [], function* ({ deploy, sql }) {
	yield* deploy({ ...CREATE, ...THREE });

	yield* outcomes([
		[
			"the deploy",
			() => deploy({ ...CREATE, ...TWO, ...THREE, "4_add_four": "insert into orders values ('four')" }),
			"failed with bad state migration: Migrations missing from the ledger at or below latest applied id 3: 2",
		],
		["orders", () => sql`select name from orders`, [{ name: "three" }]],
	]);
});

deploys.it("two migrations that took the same number are told apart before anything runs", [], function* ({ deploy, sql }) {
	yield* deploy({ ...CREATE, ...TWO, ...THREE });
	const renumbered = { ...CREATE, "2_add_paper": "insert into orders values ('paper')", ...THREE, "4_add_two": TWO["2_add_two"] };
	const never = { apply: sql`create table never ()`, name: "never", pending: Effect.undefined };

	yield* outcomes([
		[
			"the deploy",
			() => deploy(renumbered, { components: [never] }),
			'failed with bad state migration: Migration 2 is recorded as "add_two" but loaded as "add_paper". The database belongs to another app or branch: give this one a DATABASE_URL of its own, or empty a local one with pnpm db:setup --fresh',
		],
		["the component's table", () => sql`select to_regclass('never') as name`, [{ name: null }]],
		["orders", () => sql`select name from orders`, [{ name: "two" }, { name: "three" }]],
		[
			"a server that starts",
			() => attempt(assertPostgresMigrations({ loader: loaderOf(renumbered) })),
			`${NOT_CURRENT}: migration 2 (add_paper); migration 4 (add_two). Run pnpm migrate.`,
		],
	]);
});

deploys.it("a server of the previous version may still start after a deploy", [], function* ({ deploy }) {
	const previous = { ...CREATE, ...TWO };
	yield* deploy({ ...previous, ...THREE });

	yield* outcomes([
		["it checks the database", () => attempt(assertPostgresMigrations({ loader: loaderOf(previous) })), undefined],
		["it migrates", () => deploy(previous), []],
	]);
});

deploys.it("of two servers that deploy at once, one migrates and the other waits for it", [], function* ({ deploy, sql, whileUncommitted }) {
	const migrations = { ...CREATE, ...TWO };

	yield* outcomes([
		["the second one", () => whileUncommitted(deploy(migrations), deploy(migrations, { lockTimeout: "Infinity" })), []],
		["orders", () => sql`select name from orders`, [{ name: "two" }]],
	]);
});

deploys.it("a deploy stops waiting for another one at its lock timeout, and the other one finishes", [], function* ({ deploy, sql }) {
	const other = yield* heldLock(deploy({ ...CREATE, ...TWO }));

	expect(yield* deploy(CREATE, { lockTimeout: "100 millis" })).toBe("failed with lock timeout error (SQLSTATE 55P03)");

	yield* other.release;
	yield* outcomes([["orders", () => sql`select name from orders`, [{ name: "two" }]]]);
});

deploys.it("a readiness check names all pending work and changes nothing", [], function* ({ sql }) {
	const work = {
		components: [{ apply: Effect.void, name: "order index", pending: Effect.succeed("index missing") }],
		loader: loaderOf({ ...CREATE, ...TWO }),
	};

	yield* outcomes([
		[
			"the check",
			() => attempt(assertPostgresMigrations(work)),
			`${NOT_CURRENT}: migration 1 (create_orders); migration 2 (add_two); component order index: index missing. Run pnpm migrate.`,
		],
		[
			"the pending work as data",
			() => pendingPostgresMigrations(work),
			{
				components: [{ detail: "index missing", name: "order index" }],
				migrations: [
					{ id: 1, name: "create_orders" },
					{ id: 2, name: "add_two" },
				],
			},
		],
		["tables", () => sql`select relname from pg_stat_user_tables`, []],
	]);
});

deploys.it("one connection is enough for a deploy of numbered migrations", [], function* ({ deploy }) {
	const { on } = yield* elsewhere({ maxConnections: 1 });

	expect(yield* on(deploy({ ...CREATE, ...TWO }))).toStrictEqual(["1_create_orders", "2_add_two"]);
});
