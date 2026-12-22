import { Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { deliveredWhileRegistering, runtime } from "#test/runtime/kit.ts";
import { worker } from "#test/workers.ts";

const Source = defineQueue({ name: "source", schema: Schema.Struct({}) });
const Target = defineQueue({ name: "target", schema: Schema.Struct({ note: Schema.String }) });

runtime.it("every registered queue exists before the first worker starts", [], function* ({ clientCalls, start }) {
	yield* start("app", [worker(Source, "succeeds"), Target]);

	expect(yield* clientCalls()).toStrictEqual([
		"start",
		"create queue source-dlq",
		"create queue source",
		"create queue target-dlq",
		"create queue target",
		"work source",
	]);
});

runtime.it(
	"a job pg-boss delivers while its worker registers already enqueues follow-up work through the runtime's service",
	[deliveredWhileRegistering("source", {})],
	function* ({ sent, settlements, start }) {
		yield* start("app", [worker(Source, { enqueues: (jobs) => jobs.enqueue(Target, { note: "follow-up" }) }), Target]);

		yield* outcomes([
			["sent", () => sent(), [{ data: expect.objectContaining({ payload: { note: "follow-up" } }), name: "target", options: undefined }]],
			["settlements", () => settlements(), ["source-delivered-on-work completed"]],
		]);
	},
);
