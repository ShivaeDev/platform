import { Schema } from "effect";
import pgBossPackage from "pg-boss/package.json" with { type: "json" };
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { schemaKit } from "#test/schema/kit.ts";
import { enqueuedBy, installed, ran, rolledBackTo, stopped } from "#test/schema/traits.ts";
import { worker } from "#test/workers.ts";

const Upgraded = defineQueue({
	name: "upgrade",
	queue: { partition: true },
	schema: Schema.Struct({ value: Schema.Number }),
	worker: { pollingIntervalSeconds: 0.5 },
});

// Version 45 predates the concurrent indexes of version 46.
const beforeVersion46 = [
	installed("jobs_test"),
	ran("producer", [Upgraded], { controller: "none", migrate: false, schema: "jobs_test" }),
	enqueuedBy(Upgraded, { value: 42 }, "job", "producer"),
	stopped("producer"),
	rolledBackTo("jobs_test", 45),
];

schemaKit.it(
	"the schema component upgrades a schema from version 45 and builds valid indexes",
	beforeVersion46,
	function* ({ answered, checkSchema, indexes, migrateSchema, schemaVersion }) {
		yield* checkSchema("jobs_test");
		expect(yield* answered()).toStrictEqual(expect.stringContaining(`installed version 45, required version ${pgBossPackage.pgboss.schema}`));

		yield* migrateSchema("jobs_test");

		yield* checkSchema("jobs_test");
		const valid = expect.objectContaining({ valid: true });
		yield* outcomes([
			["check", () => answered(), "done"],
			["indexes", () => indexes("jobs_test", "_i1[4-7]$"), [valid, valid, valid, valid, valid, valid, valid, valid]],
			["version", () => schemaVersion("jobs_test"), pgBossPackage.pgboss.schema],
		]);
	},
);

schemaKit.it(
	"work queued before the schema component upgrade runs once a worker starts after it",
	beforeVersion46,
	function* ({ attempts, migrateSchema, start, untilJob }) {
		yield* migrateSchema("jobs_test");
		expect(yield* attempts(Upgraded)).toStrictEqual([]);

		yield* start("app", [worker(Upgraded, "succeeds")], { migrate: false, schema: "jobs_test" });
		yield* untilJob("job", "completed");

		expect(yield* attempts(Upgraded)).toStrictEqual(["job"]);
	},
);
