import { Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { schemaKit } from "#test/schema/kit.ts";
import { brokenSchema, enqueuedBy, installed, installedTemplate, ran, stopped } from "#test/schema/traits.ts";
import { worker } from "#test/workers.ts";

const Installed = defineQueue({ name: "installed", schema: Schema.Struct({ value: Schema.Number }) });

schemaKit.it(
	"a runtime on a clone of the installed template runs a deferred job without migrating",
	[installedTemplate],
	function* ({ attempts, enqueue, job, start, storedRows, untilJob }) {
		yield* outcomes([
			["instances", () => storedRows("jobs_test", "instance"), 0],
			["queues", () => storedRows("jobs_test", "queue"), 0],
			["schedules", () => storedRows("jobs_test", "schedule"), 0],
		]);

		yield* start("app", [worker(Installed, { defers: "Next fetch", until: "now" }, "succeeds")], { migrate: false, schema: "jobs_test" });
		yield* enqueue("app", Installed, { value: 42 }, { as: "job" });
		yield* untilJob("job", "completed");

		yield* outcomes([
			["attempts", () => attempts(Installed), ["job", "job"]],
			["job", () => job("job"), expect.objectContaining({ data: { value: 42 }, retryCount: 0, state: "completed" })],
		]);
	},
);

schemaKit.it("a runtime with migrations disabled cannot start in an empty database", [], function* ({ start, startup }) {
	expect(yield* startup("app")).toBe("never started");

	yield* start("app", [], { controller: "none", migrate: false });

	expect(yield* startup("app")).toMatch(/^start failed with /u);
});

const Preserved = defineQueue({ name: "preserved", schema: Schema.Struct({ value: Schema.Number }) });

schemaKit.it(
	"installing the default schema again keeps the jobs already queued",
	[
		installed(),
		ran("producer", [Preserved], { controller: "none", migrate: false }),
		enqueuedBy(Preserved, { value: 7 }, "job", "producer"),
		stopped("producer"),
	],
	function* ({ attempts, installSchema, job, start, untilJob }) {
		expect(yield* job("job")).toMatchObject({ state: "created" });

		yield* installSchema();
		yield* start("app", [worker(Preserved, "succeeds")], { migrate: false });
		yield* untilJob("job", "completed");

		expect(yield* attempts(Preserved)).toStrictEqual(["job"]);
	},
);

schemaKit.it(
	"a failed install answers with a typed install error and leaves the connection usable",
	[brokenSchema("broken")],
	function* ({ answered, checkSchema, installSchema }) {
		yield* installSchema("broken");
		expect(yield* answered()).toMatch(/^install failed with /u);

		yield* installSchema();

		yield* checkSchema();
		expect(yield* answered()).toBe("done");
	},
);
