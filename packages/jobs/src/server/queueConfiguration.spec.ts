import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineSchedule } from "#server/defineSchedule.ts";
import { defineQueue } from "#server/definition.ts";
import { deadlock } from "#test/runtime/deadlock.ts";
import { queueCreationFails, runtime, stopped } from "#test/runtime/kit.ts";
import { scheduled } from "#test/workers.ts";

const Initial = defineSchedule({ cron: "0 * * * *", name: "cleanup", queue: { expireInSeconds: 15 } });

runtime.it(
	"restarting with unchanged queue settings leaves the stored queue alone",
	[stopped("first", [scheduled(Initial, "succeeds")])],
	function* ({ start, updatedQueues }) {
		yield* start("second", [scheduled(Initial, "succeeds")]);

		expect(yield* updatedQueues()).toStrictEqual([]);
	},
);

const Contended = defineQueue({ name: "contended", queue: { partition: true }, schema: Schema.Struct({}) });

runtime.it(
	"queue creation that PostgreSQL rolls back as a deadlock victim is tried again 25ms after the first and 50ms after the second, until it succeeds",
	[queueCreationFails("PostgreSQL picks queue creation as a deadlock victim twice", deadlock(), deadlock())],
	function* ({ clockPasses, createdQueues, queueCreationAttempts, startsInBackground, startup, startupFinishes }) {
		yield* startsInBackground("app", [Contended]);
		yield* clockPasses(24);
		yield* outcomes([["creation attempts", () => queueCreationAttempts(), 1]]);

		yield* clockPasses(1);
		yield* outcomes([["creation attempts", () => queueCreationAttempts(), 2]]);

		yield* clockPasses(49);
		yield* outcomes([
			["app runtime", () => startup("app"), "still starting"],
			["creation attempts", () => queueCreationAttempts(), 2],
		]);

		yield* clockPasses(1);
		yield* startupFinishes("app");
		yield* outcomes([
			["app runtime", () => startup("app"), "started"],
			["created queues", () => Effect.map(createdQueues(), (queues) => queues.map(({ name }) => name)), ["contended-dlq", "contended"]],
			["creation attempts", () => queueCreationAttempts(), 4],
		]);
	},
	{ clock: "test" },
);

runtime.it(
	"queue creation gives up after six deadlocks and fails registration with the last one",
	[queueCreationFails("PostgreSQL picks queue creation as a deadlock victim seven times", ...Array.from({ length: 7 }, deadlock))],
	function* ({ clockPasses, queueCreationAttempts, startsInBackground, startup, startupFinishes }) {
		yield* startsInBackground("app", [Contended]);
		yield* clockPasses(775);
		yield* startupFinishes("app");

		yield* outcomes([
			["app runtime", () => startup("app"), "register contended failed with deadlock detected"],
			["creation attempts", () => queueCreationAttempts(), 6],
		]);
	},
);

runtime.it(
	"a queue creation failure other than a deadlock fails registration on the first attempt",
	[
		queueCreationFails(
			"queue creation hits a unique violation",
			Object.assign(new Error("duplicate key value violates unique constraint"), { code: "23505" }),
			deadlock(),
		),
	],
	function* ({ queueCreationAttempts, start, startup }) {
		yield* start("app", [Contended]);

		yield* outcomes([
			["app runtime", () => startup("app"), "register contended failed with duplicate key value violates unique constraint"],
			["creation attempts", () => queueCreationAttempts(), 1],
		]);
	},
);
