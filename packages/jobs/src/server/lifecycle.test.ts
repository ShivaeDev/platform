import { Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { clientStartFails, clientStopFails, queueCreationFails, running, runtime } from "#test/runtime/kit.ts";
import { worker } from "#test/workers.ts";

const Broken = defineQueue({ name: "broken", schema: Schema.Struct({}) });

runtime.it(
	"a runtime whose queue registration fails stops the client it started",
	[queueCreationFails("pg-boss cannot create queues", new Error("queue unavailable"))],
	function* ({ clientCalls, start, startup }) {
		yield* start("app", [worker(Broken, "succeeds")]);

		yield* outcomes([
			["app runtime", () => startup("app"), "register broken failed with queue unavailable"],
			["client calls", () => clientCalls(), ["start", "stop"]],
		]);
	},
);

runtime.it(
	"a runtime whose client fails to start still stops that client, and keeps the start error when stopping fails too",
	[clientStartFails("external client initialization failed"), clientStopFails("external client teardown failed")],
	function* ({ clientCalls, start, startup }) {
		yield* start("app", []);

		yield* outcomes([
			["app runtime", () => startup("app"), "start failed with external client initialization failed"],
			["client calls", () => clientCalls(), ["start", "stop"]],
		]);
	},
);

runtime.it(
	"a failing client stop is logged as a stop error and the runtime still stops",
	[clientStopFails("external client teardown failed"), running("app")],
	function* ({ logged, stop }) {
		yield* stop("app");

		expect(yield* logged()).toStrictEqual([{ level: "Error", message: "stop failed with external client teardown failed" }]);
	},
);
