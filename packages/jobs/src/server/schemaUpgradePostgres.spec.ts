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
});

// Version 44 predates the concurrent index builds of versions 45 and 46.
const beforeConcurrentIndexes = [
	installed("jobs_test"),
	ran("producer", [Upgraded], { controller: "none", migrate: false, schema: "jobs_test" }),
	enqueuedBy(Upgraded, { value: 42 }, "job", "producer"),
	stopped("producer"),
	rolledBackTo("jobs_test", 44),
];

schemaKit.it(
	"the schema component upgrades a schema from version 44 with its concurrent indexes, and work queued before it runs afterwards",
	beforeConcurrentIndexes,
	function* ({ answered, attempts, checkSchema, indexes, migrateSchema, start, untilJob }) {
		yield* checkSchema("jobs_test");
		expect(yield* answered()).toStrictEqual(expect.stringContaining(`installed version 44, required version ${pgBossPackage.pgboss.schema}`));

		yield* migrateSchema("jobs_test");

		yield* checkSchema("jobs_test");
		const valid = expect.objectContaining({ valid: true });
		yield* outcomes([
			["check", () => answered(), "done"],
			["indexes", () => indexes("jobs_test", "_i1[3-7]$"), [valid, valid, valid, valid, valid, valid, valid, valid, valid, valid]],
		]);

		yield* start("app", [worker(Upgraded, "succeeds")], { migrate: false, schema: "jobs_test" });
		yield* untilJob("job", "completed");

		expect(yield* attempts(Upgraded)).toStrictEqual(["job"]);
	},
);
