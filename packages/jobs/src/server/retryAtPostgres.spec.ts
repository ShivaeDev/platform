import { Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { running } from "#test/postgres/traits.ts";
import { worker, workerBy } from "#test/workers.ts";

const Sync = defineQueue({
	name: "sync",
	queue: { policy: "stately", retryLimit: 0 },
	schema: Schema.Struct({ account: Schema.String }),
});

database.it(
	"a job that asks to wait until tomorrow stays untaken while the worker does other work, and nobody hears of a retry, an error or a dead letter",
	[running("app", [workerBy(Sync, ({ account }) => (account === "ada" ? { defers: "Provider quota", until: "tomorrow" } : "succeeds"))])],
	function* ({ attempts, deadLettered, deferrals, enqueue, job, loggedClientErrors, spans, untilDeferred, untilIdle, untilJob, untilJobSpanEnds }) {
		yield* enqueue("app", Sync, { account: "ada" }, { as: "ada's sync", singletonKey: "ada" });
		yield* untilDeferred("app", Sync, 1);
		yield* untilJobSpanEnds("ada's sync");
		yield* enqueue("app", Sync, { account: "bob" }, { as: "bob's sync", singletonKey: "bob" });
		yield* untilJob("bob's sync", "completed");
		yield* untilIdle("app");

		yield* outcomes([
			["attempts", () => attempts(Sync), ["ada's sync", "bob's sync"]],
			["dead-lettered", () => deadLettered(Sync), []],
			["deferrals", () => deferrals("app", Sync), [{ at: "the time the worker asked for", reason: "Provider quota" }]],
			["ada's sync", () => job("ada's sync"), expect.objectContaining({ retryCount: 0, singletonKey: "ada", state: "retry" })],
			["logged client errors", () => loggedClientErrors(), []],
			[
				"spans",
				() => spans(),
				expect.arrayContaining([
					expect.objectContaining({
						events: [expect.stringMatching(/^job\.deferred \{"at":"[^"]+","reason":"Provider quota"\}$/u)],
						name: "sync",
						outcome: "succeeded",
					}),
				]),
			],
		]);
	},
);

const Due = defineQueue({ name: "due", schema: Schema.Struct({}), worker: { pollingIntervalSeconds: 600 } });

database.it(
	"a deferred job runs again under its own id once the time it asked for comes, long before its worker's next poll and without spending a retry",
	[running("app", [worker(Due, { defers: "Slow down", until: { afterMillis: 1500 } }, "succeeds")])],
	function* ({ attempts, deferralsKept, enqueue, job, timePasses, untilFinished, untilWakeScheduled }) {
		yield* enqueue("app", Due, {}, { as: "due job" });
		yield* untilWakeScheduled("2 seconds");
		yield* timePasses(1501);
		yield* untilFinished(Due, 1);

		yield* outcomes([
			["attempts", () => attempts(Due), ["due job", "due job"]],
			["deferrals", () => deferralsKept("due job"), ["ran again at or after the deferral time"]],
			["due job", () => job("due job"), expect.objectContaining({ retryCount: 0 })],
		]);
	},
);
