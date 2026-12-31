import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineSchedule } from "#server/defineSchedule.ts";
import { defineQueue } from "#server/definition.ts";
import { jobsStory, running, stopped } from "#test/jobsStory.ts";

const Empty = Schema.Struct({});
const Orders = defineQueue({ name: "orders", queue: { expireInSeconds: 10, retryLimit: 1 }, schema: Empty });
const ChangedOrders = defineQueue({ name: "orders", queue: { expireInSeconds: 45, retryLimit: 5 }, schema: Empty });
const StatelyOrders = defineQueue({ key: [], name: "orders", queue: { expireInSeconds: 60, policy: "stately" }, schema: Empty });
const firstDeploy = [running("first deploy", [Orders]), stopped("first deploy")];

jobsStory.it(
	"a start with changed queue options updates the stored queue for new jobs, and one with another policy is refused and leaves it alone",
	firstDeploy,
	function* ({ adminSends, start, stored, storedQueue }) {
		yield* start("second deploy", [ChangedOrders]);
		yield* adminSends(Orders, {}, { as: "new order" });

		expect(yield* start("third deploy", [StatelyOrders])).toBe("Queue orders cannot change options after creation: policy");
		yield* outcomes([
			["new job", () => stored("orders"), [{ expireInSeconds: 45, retryLimit: 5 }]],
			["stored queue", () => storedQueue("orders"), { expireInSeconds: 45, policy: "standard", retryLimit: 5 }],
		]);
	},
);

const PatientOrders = defineQueue({ name: "orders", schema: Empty });

jobsStory.it(
	"a queue that sets no retries tries a job ten times with doubling waits, also when an earlier deploy stored fewer",
	firstDeploy,
	function* ({ adminSends, start, stored }) {
		yield* start("second deploy", [PatientOrders]);
		yield* adminSends(Orders, {}, { as: "new order" });

		expect(yield* stored("orders")).toMatchObject([{ retryBackoff: true, retryLimit: 9 }]);
	},
);

const works = Orders.handle(() => Effect.void);
const RETIRED = "pg-boss register failed: TypeError: Retired queues must not be registered or used as dead-letter queues";

jobsStory.it("a start with names that contradict each other is refused", [], function* ({ start }) {
	const OrdersSchedule = defineSchedule({ cron: "17 3 * * *", name: "orders" });
	yield* outcomes([
		[
			"a queue and a schedule share a name",
			() => start("app", [works, OrdersSchedule.run(Effect.void)]),
			"pg-boss register failed: TypeError: pg-boss job names must be unique",
		],
		["a current queue is to be retired", () => start("app", [works], { retired: ["orders"] }), RETIRED],
		["a current queue's dead letters are to be retired", () => start("app", [works], { retired: ["orders-dlq"] }), RETIRED],
	]);
});

jobsStory.it("a start that PostgreSQL refuses names the cause without the connection string", [], function* ({ start }) {
	// The shared test PostgreSQL serves no TLS.
	expect(yield* start("app", [], { sslMode: "require" })).toBe("pg-boss start failed: Error: The server does not support SSL connections");
});

const Receipts = defineQueue({ name: "receipts", schema: Empty });

jobsStory.it(
	"workers and what stores their jobs share one client, which reports its readiness once and stops once",
	[running("app", [Orders, Receipts.handle(() => Effect.void)])],
	function* ({ clients, enqueue, logged, stop, untilJob }) {
		yield* enqueue("app", Receipts, {}, { as: "receipt 42" });
		yield* untilJob("receipt 42", "completed");
		yield* stop("app");

		yield* outcomes([
			["clients", () => clients(), { created: 1, stopped: 1 }],
			["log", () => logged("app"), [{ level: "Info", message: "Worker ready to take jobs" }]],
		]);
	},
);
