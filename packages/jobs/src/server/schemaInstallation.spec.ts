import { Schema } from "effect";
import pgBossPackage from "pg-boss/package.json" with { type: "json" };
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { schemaKit } from "#test/schema/kit.ts";
import {
	announcedChanges,
	enqueuedBy,
	installed,
	installedByPgBoss,
	ran,
	rolledBackTo,
	snapshotHeld,
	stopped,
	upgradedTo,
} from "#test/schema/traits.ts";
import { worker } from "#test/workers.ts";

const Orders = defineQueue({ name: "orders", schema: Schema.Struct({ id: Schema.Number }) });

// Version 44 predates the concurrent index builds of versions 45 and 46.
const OLDER_VERSION = 44;

// The upgrade from version 48 builds a single index.
const ONE_BUILD_BEHIND = 48;

const NEWER_VERSION = pgBossPackage.pgboss.schema + 1;

const queuedJob = [
	installed(),
	ran("producer", [Orders], { controller: "none" }),
	enqueuedBy(Orders, { id: 42 }, "order 42", "producer"),
	stopped("producer"),
];

schemaKit.it(
	"a schema from an older pg-boss is reported as not ready until migration upgrades it, and the jobs queued before then run, also after another installation",
	[...queuedJob, rolledBackTo("pgboss", OLDER_VERSION)],
	function* ({ answered, attempts, checkSchema, indexes, installSchema, migrateSchema, start, untilJob }) {
		yield* checkSchema();
		expect(yield* answered()).toStrictEqual(
			expect.stringContaining(`installed version ${OLDER_VERSION}, required version ${pgBossPackage.pgboss.schema}`),
		);

		yield* migrateSchema();
		yield* checkSchema();
		yield* outcomes([
			["check", () => answered(), "done"],
			["indexes", () => indexes("pgboss", "_i1[3-7]$"), Array.from({ length: 5 }, () => ({ valid: true }))],
		]);

		yield* installSchema();
		expect(yield* answered()).toBe("done");

		yield* start("app", [worker(Orders, "succeeds")]);
		yield* untilJob("order 42", "completed");
		expect(yield* attempts(Orders)).toStrictEqual(["order 42"]);
	},
);

schemaKit.it(
	"an older release deployed again leaves the schema of a newer pg-boss as it is, and it runs the jobs queued before",
	[...queuedJob, upgradedTo("pgboss", NEWER_VERSION)],
	function* ({ answered, attempts, checkSchema, installedVersion, migrateSchema, start, startup, untilJob }) {
		yield* migrateSchema();
		yield* checkSchema();
		yield* outcomes([
			["check", () => answered(), "done"],
			["installed version", () => installedVersion(), [{ version: NEWER_VERSION }]],
		]);

		yield* start("app", [worker(Orders, "succeeds")]);
		expect(yield* startup("app")).toBe("started");
		yield* untilJob("order 42", "completed");
		expect(yield* attempts(Orders)).toStrictEqual(["order 42"]);
	},
);

schemaKit.it(
	"a release that is still serving finishes its job and takes the next one while a new release upgrades the schema",
	[
		installed(),
		ran("old release", [worker(Orders, { waitsFor: "the upgrade" }, "succeeds")], {}),
		enqueuedBy(Orders, { id: 42 }, "order 42", "old release"),
		rolledBackTo("pgboss", OLDER_VERSION),
	],
	function* ({ answered, attempts, checkSchema, enqueue, migrateSchema, open, untilAttempts, untilJob }) {
		yield* untilAttempts(Orders, 1);
		yield* migrateSchema();
		yield* checkSchema();
		expect(yield* answered()).toBe("done");

		yield* open("the upgrade");
		yield* untilJob("order 42", "completed");
		yield* enqueue("old release", Orders, { id: 43 }, { as: "order 43" });
		yield* untilJob("order 43", "completed");
		expect(yield* attempts(Orders)).toStrictEqual(["order 42", "order 43"]);
	},
);

schemaKit.it(
	"an app that runs while the next release migrates keeps working, and the database stops announcing every job change but keeps the trigger that the older release looks for",
	[installed(), ran("old release", [worker(Orders, "succeeds")], {}), announcedChanges("pgboss")],
	function* ({ announcements, answered, checkSchema, enqueue, migrateSchema, untilJob }) {
		expect(yield* announcements("pgboss")).toStrictEqual([
			{ enabled: true, table: "job" },
			{ enabled: true, table: "job_common" },
		]);

		yield* migrateSchema();
		yield* checkSchema();
		yield* outcomes([
			["check", () => answered(), "done"],
			[
				"announcements",
				() => announcements("pgboss"),
				[
					{ enabled: false, table: "job" },
					{ enabled: false, table: "job_common" },
				],
			],
		]);

		yield* enqueue("old release", Orders, { id: 42 }, { as: "order 42" });
		yield* untilJob("order 42", "completed");
	},
);

schemaKit.it(
	"a schema that only pg-boss installed is reported with everything Platform adds to it, and a runtime that may not migrate cannot start without a schema",
	[installedByPgBoss("mail_jobs")],
	function* ({ answered, checkSchema, migrateSchema, start, startup }) {
		yield* checkSchema("mail_jobs");
		expect(yield* answered()).toContain(
			"schema mail_jobs, missing dead-letter resolution trigger, effect_job_deferral, effect_job_deferral_keep_until, effect_stately_deferral(), effect_stately_deferral trigger",
		);

		yield* migrateSchema("mail_jobs");
		yield* checkSchema("mail_jobs");
		expect(yield* answered()).toBe("done");

		yield* start("app", [], { controller: "none" });
		expect(yield* startup("app")).toMatch(/^start failed with /u);
	},
);

schemaKit.it(
	"an upgrade whose concurrent index build was cancelled fails, and installing again repairs the index it left invalid",
	[...queuedJob, rolledBackTo("pgboss", ONE_BUILD_BEHIND), snapshotHeld],
	function* ({
		answered,
		cancelBlockedIndexBuild,
		indexes,
		installationFinishes,
		installSchema,
		pauseBetweenBuildsEnds,
		releaseSnapshot,
		startInstallingSchema,
	}) {
		yield* startInstallingSchema("pgboss");
		yield* cancelBlockedIndexBuild();
		yield* installationFinishes();
		yield* releaseSnapshot();

		yield* outcomes([
			["answer", () => answered(), expect.stringMatching(/^install failed with /u)],
			["common index", () => indexes("pgboss", "^job_common_i18$"), [expect.objectContaining({ valid: false })]],
		]);

		yield* pauseBetweenBuildsEnds();
		yield* installSchema();

		const repaired = expect.objectContaining({ valid: true });
		expect(yield* indexes("pgboss", "i18$")).toStrictEqual([repaired]);
	},
);
