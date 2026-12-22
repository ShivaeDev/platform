import { Schema } from "effect";
import pgBossPackage from "pg-boss/package.json" with { type: "json" };
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { schemaKit } from "#test/schema/kit.ts";
import { enqueuedBy, installed, installedByPgBoss, ran, rolledBackTo, snapshotHeld, stopped } from "#test/schema/traits.ts";
import { worker } from "#test/workers.ts";

const Orders = defineQueue({ name: "orders", queue: { partition: true }, schema: Schema.Struct({ id: Schema.Number }) });

// Version 44 predates the concurrent index builds of versions 45 and 46.
const OLDER_VERSION = 44;

const queuedJob = [
	installed(),
	ran("producer", [Orders], { controller: "none", migrate: false }),
	enqueuedBy(Orders, { id: 42 }, "order 42", "producer"),
	stopped("producer"),
];

schemaKit.it(
	"installing the schema again keeps the jobs already queued, and they run",
	queuedJob,
	function* ({ answered, attempts, installSchema, start, untilJob }) {
		yield* installSchema();
		expect(yield* answered()).toBe("done");

		yield* start("app", [worker(Orders, "succeeds")], { migrate: false });
		yield* untilJob("order 42", "completed");

		expect(yield* attempts(Orders)).toStrictEqual(["order 42"]);
	},
);

schemaKit.it(
	"a schema from an older pg-boss is reported as not ready until migration upgrades it, and the jobs queued before then run",
	[...queuedJob, rolledBackTo("pgboss", OLDER_VERSION)],
	function* ({ answered, attempts, checkSchema, indexes, migrateSchema, start, untilJob }) {
		yield* checkSchema();
		expect(yield* answered()).toStrictEqual(
			expect.stringContaining(`installed version ${OLDER_VERSION}, required version ${pgBossPackage.pgboss.schema}`),
		);

		yield* migrateSchema();
		yield* checkSchema();
		yield* outcomes([
			["check", () => answered(), "done"],
			["indexes", () => indexes("pgboss", "_i1[3-7]$"), Array.from({ length: 10 }, () => ({ valid: true }))],
		]);

		yield* start("app", [worker(Orders, "succeeds")], { migrate: false });
		yield* untilJob("order 42", "completed");
		expect(yield* attempts(Orders)).toStrictEqual(["order 42"]);
	},
);

schemaKit.it(
	"a schema that only pg-boss installed is reported with everything Platform adds to it, and a runtime that may not migrate cannot start without a schema",
	[installedByPgBoss("mail_jobs")],
	function* ({ answered, checkSchema, migrateSchema, start, startup }) {
		yield* checkSchema("mail_jobs");
		expect(yield* answered()).toContain(
			"schema mail_jobs, missing dead-letter resolution trigger, effect_job_changed(), effect_job_changed trigger, effect_job_deferral, effect_job_deferral_keep_until, effect_stately_deferral(), effect_stately_deferral trigger",
		);

		yield* migrateSchema("mail_jobs");
		yield* checkSchema("mail_jobs");
		expect(yield* answered()).toBe("done");

		yield* start("app", [], { controller: "none", migrate: false });
		expect(yield* startup("app")).toMatch(/^start failed with /u);
	},
);

schemaKit.it(
	"an upgrade whose concurrent index build was cancelled fails, and installing again repairs the index it left invalid",
	[...queuedJob, rolledBackTo("pgboss", OLDER_VERSION), snapshotHeld],
	function* ({ answered, cancelBlockedIndexBuild, indexes, installationFinishes, installSchema, releaseSnapshot, startInstallingSchema }) {
		yield* startInstallingSchema("pgboss");
		yield* cancelBlockedIndexBuild();
		yield* installationFinishes();
		yield* releaseSnapshot();

		yield* outcomes([
			["answer", () => answered(), expect.stringMatching(/^install failed with /u)],
			["common index", () => indexes("pgboss", "^job_common_i13$"), [expect.objectContaining({ valid: false })]],
		]);

		yield* installSchema();

		const repaired = expect.objectContaining({ valid: true });
		expect(yield* indexes("pgboss", "i13$")).toStrictEqual([repaired, repaired]);
	},
);
