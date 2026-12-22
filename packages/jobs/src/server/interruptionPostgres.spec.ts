import { Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { storedTogether } from "#test/postgres/traits.ts";
import { workerBy } from "#test/workers.ts";

const Interrupted = defineQueue({ name: "interrupted", queue: { expireInSeconds: 2, retryLimit: 0 }, schema: Schema.Struct({ id: Schema.Number }) });

const batch = storedTogether(
	Interrupted,
	[0, 1, 2].map((id) => ({ as: `job ${id}`, data: { id }, priority: 10 - id })),
);
database.it(
	"an attempt that interrupts itself keeps the jobs before it completed, and pg-boss fails it and the rest of its batch once they expire",
	[batch],
	function* ({ attempts, job, start, storedStates, timePasses, untilInterrupted, untilSettled }) {
		yield* start("app", [workerBy(Interrupted, ({ id }) => (id === 1 ? "interrupts itself" : "succeeds"))], { handsBatchesOver: "by priority" });
		yield* untilInterrupted(Interrupted, 1);

		yield* outcomes([
			["attempts", () => attempts(Interrupted), ["job 0", "job 1"]],
			["stored states", () => storedStates("interrupted"), { "job 0": "completed", "job 1": "active", "job 2": "active" }],
		]);

		yield* timePasses("2 seconds");
		yield* timePasses("500 millis");
		yield* untilSettled(Interrupted, 3);

		const expired = expect.objectContaining({ error: "Error: handler execution exceeded 2s", state: "failed" });
		yield* outcomes([
			["job 0", () => job("job 0"), expect.objectContaining({ state: "completed" })],
			["job 1", () => job("job 1"), expired],
			["job 2", () => job("job 2"), expired],
		]);
	},
);
