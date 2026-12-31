import { Effect, Fiber } from "effect";
import { expect } from "vitest";
import { waitForBlockedSessions } from "@shivaedev/test-sql/server/waitForBlockedSessions.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { pendingPostgresMigrations } from "#pendingPostgresMigrations.ts";
import { component, deploys, loaderOf } from "#test/deploys.ts";

const CREATE = { "1_create_orders": "create table orders (name text primary key)" };
const ADD = { "2_add_two": "insert into orders values ('two')" };
const LOCK_TIMEOUT = "failed with lock timeout error (SQLSTATE 55P03)";

deploys.it(
	"a component that needs its own connection runs once the migrations are committed, also when no migration is new",
	[],
	function* ({ deploy, sql }) {
		const orderIndex = {
			apply: sql`create index concurrently if not exists by_name on orders (name)`,
			name: "order index",
			pending: Effect.map(sql`select 1 from pg_indexes where indexname = 'by_name'`, ([found]) =>
				found === undefined ? "index missing" : undefined,
			),
		};
		const options = { components: [orderIndex] };
		const pending = pendingPostgresMigrations({ ...options, loader: loaderOf(CREATE) });

		yield* outcomes([
			["the first deploy", () => deploy(CREATE, options), ["1_create_orders"]],
			["pending work", () => pending, { components: [], migrations: [] }],
			["the index is dropped", () => sql`drop index by_name`, []],
			["pending work", () => pending, { components: [{ detail: "index missing", name: "order index" }], migrations: [] }],
			["the next deploy", () => deploy(CREATE, options), []],
			["pending work", () => pending, { components: [], migrations: [] }],
		]);
	},
);

deploys.it("a failed component is logged by name, and the migrations before it stay applied", [], function* ({ deploy, errors, sql }) {
	const storage = component("jobs storage", Effect.fail(new Error("storage unavailable")));

	yield* outcomes([
		["the deploy", () => deploy({ ...CREATE, ...ADD }, { components: [storage] }), "failed with storage unavailable"],
		["orders", () => sql`select name from orders`, [{ name: "two" }]],
		["logged", () => errors(), ["Schema component jobs storage failed. Error: storage unavailable {}"]],
	]);
});

deploys.it(
	"components of two servers never run at the same time, and a server that will not wait gives up",
	[],
	function* ({ deploy, slowComponent, sql }) {
		const slow = yield* slowComponent();
		const first = yield* Effect.forkScoped(deploy(CREATE, { components: [slow.component] }));
		yield* slow.entered;
		const [holder] = yield* sql`select pid from pg_locks where locktype = 'advisory' and granted
		and database = (select oid from pg_database where datname = current_database())`;

		let secondRan = false;
		const observer = component(
			"observer",
			Effect.sync(() => {
				secondRan = true;
			}),
		);
		const second = yield* Effect.forkScoped(deploy({ ...CREATE, ...ADD }, { components: [observer] }));
		yield* waitForBlockedSessions(Number(holder?.pid));
		yield* outcomes([
			["a server that will not wait", () => deploy(CREATE, { lockTimeout: "100 millis" }), LOCK_TIMEOUT],
			["orders", () => sql`select name from orders`, []],
			["the second server's component ran", () => secondRan, false],
		]);

		yield* slow.goOn;

		yield* outcomes([
			["the first server", () => Fiber.join(first), ["1_create_orders"]],
			["the second", () => Fiber.join(second), ["2_add_two"]],
			["its component ran", () => secondRan, true],
		]);
		const waits = Effect.flatMap(sql.reserve, (connection) => connection.execute("select current_setting('lock_timeout') as wait", [], undefined));
		const everyConnection = yield* Effect.scoped(Effect.replicateEffect(waits, 6));
		expect(new Set(everyConnection.flat().map(({ wait }) => wait))).toStrictEqual(new Set(["0"]));
	},
);

deploys.it("a deploy interrupted in a component frees the lock", [], function* ({ deploy, slowComponent }) {
	const slow = yield* slowComponent();
	const first = yield* Effect.forkScoped(deploy(CREATE, { components: [slow.component] }));
	yield* slow.entered;

	yield* Fiber.interrupt(first);

	expect(yield* deploy(CREATE, { lockTimeout: "100 millis" })).toStrictEqual([]);
});
