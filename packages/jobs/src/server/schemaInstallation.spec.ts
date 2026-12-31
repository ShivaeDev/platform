import { Effect, Schema } from "effect";
import pgBossPackage from "pg-boss/package.json" with { type: "json" };
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { waitsAt } from "#test/attempts.ts";
import { enqueued, enqueuedEarlier, jobsStory, running, waiting } from "#test/jobsStory.ts";
import { installed, installedByPgBoss } from "#test/schemaTraits.ts";

const Orders = defineQueue({ name: "orders", schema: Schema.Struct({ id: Schema.Number }) });
const works = Orders.handle(() => Effect.void);
const required = pgBossPackage.pgboss.schema;

// Version 44 predates the concurrent index builds of versions 45 and 46.
const OLDER_VERSION = 44;

// The upgrade from version 48 builds a single index.
const ONE_BUILD_BEHIND = 48;

jobsStory.it(
	"a schema from an older pg-boss is reported as not ready until migration upgrades it, and the jobs queued before then run, also after another installation",
	[installed("older_jobs"), enqueuedEarlier(Orders, { id: 42 }, { as: "order 42", schema: "older_jobs" })],
	function* ({ checks, indexes, installs, migrates, rollsBackTo, start, untilJob }) {
		yield* rollsBackTo("older_jobs", OLDER_VERSION);
		expect(yield* checks("older_jobs")).toContain(`installed version ${OLDER_VERSION}, required version ${required}`);

		yield* migrates("older_jobs");
		yield* outcomes([
			["check", () => checks("older_jobs"), "done"],
			["indexes", () => indexes("older_jobs", "_i1[3-7]$"), Array.from({ length: 5 }, () => ({ valid: true }))],
			["another installation", () => installs("older_jobs"), "done"],
		]);
		yield* start("app", [works], { schema: "older_jobs" });
		yield* untilJob("order 42", "completed");
	},
);

jobsStory.it(
	"an older release deployed again leaves the schema of a newer pg-boss as it is, and it runs the jobs queued before",
	[installed("newer_jobs"), enqueuedEarlier(Orders, { id: 42 }, { as: "order 42", schema: "newer_jobs" })],
	function* ({ checks, migrates, start, untilJob, version }) {
		yield* version("newer_jobs", required + 1);
		yield* migrates("newer_jobs");
		yield* outcomes([
			["check", () => checks("newer_jobs"), "done"],
			["installed version", () => version("newer_jobs"), required + 1],
		]);

		yield* start("app", [works], { schema: "newer_jobs" });
		yield* untilJob("order 42", "completed");
	},
);

jobsStory.it(
	"a release that is still serving finishes its job and takes the next one while a new release upgrades the schema",
	[
		installed("served_jobs"),
		running("old release", [Orders.handle(() => waitsAt("the upgrade"))], { schema: "served_jobs" }),
		enqueued(Orders, { id: 42 }, { as: "order 42", by: "old release" }),
		waiting("the upgrade"),
	],
	function* ({ checks, enqueue, migrates, open, rollsBackTo, untilJob }) {
		yield* rollsBackTo("served_jobs", OLDER_VERSION);
		yield* migrates("served_jobs");
		expect(yield* checks("served_jobs")).toBe("done");

		yield* open("the upgrade");
		yield* untilJob("order 42", "completed");
		yield* enqueue("old release", Orders, { id: 43 }, { as: "order 43" });
		yield* untilJob("order 43", "completed");
	},
);

jobsStory.it(
	"a schema that only pg-boss installed is reported with everything Platform adds to it, and a runtime that may not migrate cannot start without a schema",
	[installedByPgBoss("mail_jobs")],
	function* ({ checks, migrates, start }) {
		expect(yield* checks("mail_jobs")).toContain(
			"schema mail_jobs, missing dead-letter resolution trigger, effect_job_deferral, effect_job_deferral_keep_until, effect_stately_deferral(), effect_stately_deferral trigger",
		);
		yield* migrates("mail_jobs");
		yield* outcomes([
			["check", () => checks("mail_jobs"), "done"],
			["start without a schema", () => start("app", [], { schema: "no_jobs" }), expect.stringMatching(/^pg-boss start failed: /u)],
		]);
	},
);

jobsStory.it(
	"an upgrade whose concurrent index build was cancelled fails, and installing again repairs the index it left invalid",
	[installed("cancelled_jobs")],
	function* ({ cancelsIndexBuild, holdsSnapshot, inBackground, indexes, installs, rollsBackTo, skipsPauseBetweenBuilds }) {
		yield* rollsBackTo("cancelled_jobs", ONE_BUILD_BEHIND);
		const snapshot = yield* holdsSnapshot();
		const installation = yield* inBackground(installs("cancelled_jobs"));
		yield* cancelsIndexBuild();
		const failure = yield* installation.ends();
		yield* snapshot.release;
		yield* outcomes([
			["installation", failure, expect.stringMatching(/^pg-boss install failed: /u)],
			["the index", () => indexes("cancelled_jobs", "^job_common_i18$"), [{ valid: false }]],
		]);

		yield* skipsPauseBetweenBuilds("cancelled_jobs");
		yield* installs("cancelled_jobs");
		expect(yield* indexes("cancelled_jobs", "i18$")).toStrictEqual([{ valid: true }]);
	},
);
