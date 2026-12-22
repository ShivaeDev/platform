import { Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineQueue } from "#server/definition.ts";
import { database } from "#test/postgres/database.ts";
import { deferred, enqueued, running } from "#test/postgres/traits.ts";
import { worker } from "#test/workers.ts";

const Deferring = defineQueue({
	name: "deferring",
	queue: { policy: "stately", retryLimit: 0 },
	schema: Schema.Struct({ id: Schema.NumberFromString }),
});

const deferring = running("app", [worker(Deferring, { defers: "Provider quota", until: "tomorrow" }, "succeeds")]);

const deferredOnce = [deferring, enqueued(Deferring, { id: 42 }, { as: "job 42", singletonKey: "account-42" }), deferred(Deferring, 1)];

database.it(
	"a deferred job stays untaken by its worker's next fetch without spending a retry, reporting an error or being dead-lettered",
	[deferring],
	function* ({ attempts, deadLettered, deferrals, enqueue, job, loggedClientErrors, untilDeferred, untilFetchesPass }) {
		yield* enqueue("app", Deferring, { id: 42 }, { as: "job 42", singletonKey: "account-42" });
		yield* untilDeferred("app", Deferring, 1);
		yield* untilFetchesPass(Deferring, 1);

		yield* outcomes([
			["attempts", () => attempts(Deferring), ["job 42"]],
			["dead-lettered", () => deadLettered(Deferring), []],
			["deferrals", () => deferrals("app", Deferring), [{ at: "the time the worker asked for", reason: "Provider quota" }]],
			["job 42", () => job("job 42"), expect.objectContaining({ retryCount: 0, singletonKey: "account-42", state: "retry" })],
			["logged client errors", () => loggedClientErrors(), []],
		]);
	},
);

database.it(
	"a deferred attempt ends its job span successfully with a job.deferred event",
	[deferring],
	function* ({ enqueue, spans, untilDeferred, untilIdle, untilJobSpanEnds }) {
		yield* enqueue("app", Deferring, { id: 42 }, { as: "job 42" });
		yield* untilDeferred("app", Deferring, 1);
		yield* untilIdle("app");
		yield* untilJobSpanEnds("job 42");

		expect(
			(yield* spans()).filter(({ name }) => name === Deferring.name).map(({ events, name, outcome }) => ({ events, name, outcome })),
		).toStrictEqual([
			{ events: [expect.stringMatching(/^job\.deferred \{"at":"[^"]+","reason":"Provider quota"\}$/u)], name: "deferring", outcome: "succeeded" },
		]);
	},
);

database.it(
	"running a deferred job now runs it again under its own id without spending a retry or waiting for the worker's next poll",
	deferredOnce,
	function* ({ attempts, deferrals, job, runDeferredNow, untilJob }) {
		expect(yield* attempts(Deferring)).toStrictEqual(["job 42"]);

		yield* runDeferredNow("app", Deferring);
		yield* untilJob("job 42", "completed");

		yield* outcomes([
			["attempts", () => attempts(Deferring), ["job 42", "job 42"]],
			["deferrals", () => deferrals("app", Deferring), []],
			["job 42", () => job("job 42"), expect.objectContaining({ retryCount: 0, singletonKey: "account-42" })],
		]);
	},
);

const Due = defineQueue({ name: "due", schema: Schema.Struct({}), worker: { pollingIntervalSeconds: 600 } });

database.it(
	"a deferred job runs again once the time it asked for comes, long before its worker's next poll",
	[running("app", [worker(Due, { defers: "Slow down", until: { afterMillis: 1500 } }, "succeeds")])],
	function* ({ deferralsKept, enqueue, job, timePasses, untilFinished, untilWakeScheduled }) {
		yield* enqueue("app", Due, {}, { as: "due job" });
		yield* untilWakeScheduled("2 seconds");
		yield* timePasses(1501);
		yield* untilFinished(Due, 1);

		yield* outcomes([
			["deferrals", () => deferralsKept("due job"), ["ran again at or after the deferral time"]],
			["due job", () => job("due job"), expect.objectContaining({ retryCount: 0 })],
		]);
	},
);
