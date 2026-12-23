import { Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineSchedule } from "#server/defineSchedule.ts";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { noServerTls, running, stoppedAfterwards } from "#test/postgres/traits.ts";
import { scheduled, worker } from "#test/workers.ts";

const Empty = Schema.Struct({});
const Orders = defineQueue({ name: "orders", queue: { expireInSeconds: 10, retryLimit: 1 }, schema: Empty });
const ChangedOrders = defineQueue({ name: "orders", queue: { expireInSeconds: 45, retryLimit: 5 }, schema: Empty });
const StatelyOrders = defineQueue({ key: [], name: "orders", queue: { expireInSeconds: 60, policy: "stately" }, schema: Empty });

database.it(
	"a start with changed queue options updates the stored queue for new jobs, and one with another policy is refused and leaves it alone",
	[running("first deploy", [Orders]), stoppedAfterwards("first deploy")],
	function* ({ adminSends, start, startup, storedJobs, storedQueue }) {
		yield* start("second deploy", [ChangedOrders]);
		yield* adminSends("orders", {}, { as: "new order" });
		yield* start("third deploy", [StatelyOrders]);

		yield* outcomes([
			["new job", () => storedJobs("orders"), [expect.objectContaining({ expireInSeconds: 45, job: "new order", retryLimit: 5 })]],
			["start with another policy", () => startup("third deploy"), "Queue orders cannot change options after creation: policy"],
			["stored queue", () => storedQueue("orders"), expect.objectContaining({ expireInSeconds: 45, policy: "standard", retryLimit: 5 })],
		]);
	},
);

const PatientOrders = defineQueue({ name: "orders", schema: Empty });

database.it(
	"a queue that sets no retries tries a job ten times with doubling waits, also when an earlier deploy stored fewer",
	[running("first deploy", [Orders]), stoppedAfterwards("first deploy")],
	function* ({ adminSends, start, storedJobs }) {
		yield* start("second deploy", [PatientOrders]);
		yield* adminSends("orders", {}, { as: "new order" });

		expect(yield* storedJobs("orders")).toStrictEqual([expect.objectContaining({ job: "new order", retryBackoff: true, retryLimit: 9 })]);
	},
);

const OrdersSchedule = defineSchedule({ cron: "17 3 * * *", name: "orders" });
const Cleanup = defineSchedule({ cron: "17 3 * * *", name: "cleanup" });
const refused = [
	{
		because: "a queue and a schedule share a name",
		jobs: [worker(Orders, "succeeds"), scheduled(OrdersSchedule, "succeeds")],
		options: {},
		says: "register failed with pg-boss job names must be unique",
	},
	{
		because: "the browser declares no queue the server has",
		jobs: [Orders],
		options: { queueNames: [] },
		says: '@test/Jobs cannot start, because its jobs and its queue names differ. Add "orders" to the queue names in makePgBoss("@test/Jobs", […]): a job with this name is in the jobs of its layer.',
	},
	{
		because: "the browser declares a schedule the server lacks",
		jobs: [Orders],
		options: { queueNames: ["cleanup", "orders"] },
		says: '@test/Jobs cannot start, because its jobs and its queue names differ. Add the job "cleanup" to the jobs of its layer, or take the name out of the queue names in makePgBoss("@test/Jobs", […]).',
	},
	{
		because: "a current queue is to be retired",
		jobs: [Orders],
		options: { retired: ["orders"] },
		says: "register failed with Retired queues must not be registered or used as dead-letter queues",
	},
	{
		because: "a current queue's dead letters are to be retired",
		jobs: [Orders],
		options: { retired: ["orders-dlq"] },
		says: "register failed with Retired queues must not be registered or used as dead-letter queues",
	},
];

database.it(
	"a start with names that contradict each other is refused before it creates a queue, and matching browser names are accepted",
	[],
	function* ({ start, startup, storedQueue }) {
		for (const { because, jobs, options, says } of refused) {
			yield* start(because, jobs, options);

			yield* outcomes([
				["orders queue", () => storedQueue("orders"), "missing"],
				[because, () => startup(because), says],
			]);
		}

		yield* start("matching", [Orders, scheduled(Cleanup, "succeeds")], { queueNames: ["cleanup", "orders"] });
		expect(yield* startup("matching")).toBe("started");
	},
);

database.it(
	"a start that PostgreSQL refuses names the cause without the connection string and leaves no connection open",
	[noServerTls],
	function* ({ start, startup, startupMessage, untilDisconnected }) {
		yield* start("app", [], { sslMode: "require" });
		yield* untilDisconnected("app");

		yield* outcomes([
			["cause", () => startup("app"), "start failed with The server does not support SSL connections"],
			["message", () => startupMessage("app"), "PgBossError: pg-boss start failed: Error"],
		]);
	},
);

const Receipts = defineQueue({ name: "receipts", schema: Empty });
const Invoices = defineQueue({ name: "invoices", schema: Empty });

database.it(
	"workers in several Layers and a producer share one client, which reports their readiness once and stops once",
	[running("app", [Orders, worker(Receipts, "succeeds")], { moreWorkers: [worker(Invoices, "succeeds")] })],
	function* ({ clientLifecycle, enqueue, logged, stop, untilJob }) {
		yield* enqueue("app", Receipts, {}, { as: "receipt 42" });
		yield* enqueue("app", Invoices, {}, { as: "invoice 42" });
		yield* untilJob("receipt 42", "completed");
		yield* untilJob("invoice 42", "completed");

		yield* stop("app");

		yield* outcomes([
			["client", () => clientLifecycle(), { created: 1, stopped: 1 }],
			["logs", () => logged("app"), [{ level: "Info", message: "Worker ready to take jobs" }]],
		]);
	},
);

database.it(
	"a start that is interrupted while PostgreSQL makes it wait leaves no connection open",
	[],
	function* ({ interruptStart, lockTable, startInBackground, unlockTable, untilBlocked, untilDisconnected }) {
		yield* lockTable("version");
		yield* startInBackground("app", [Orders]);
		yield* untilBlocked("app");

		yield* interruptStart("app");
		yield* unlockTable();

		yield* untilDisconnected("app");
	},
);
