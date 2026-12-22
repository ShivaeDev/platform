import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { database } from "#test/postgres/database.ts";
import { enqueued, reached, running, waiting } from "#test/postgres/traits.ts";
import { pullRequestQueue, pullRequestWorker, reconcile, refresh } from "#test/singletonQueueOptions.ts";

const Gated = pullRequestQueue();
const gated = running("app", [pullRequestWorker(Gated, { reconcile: { waitsFor: "release" }, refresh: { waitsFor: "release" } })]);
const refreshing = [gated, enqueued(Gated, refresh(42), { as: "refresh 42" }), waiting("release")];

database.it(
	"a job for an entity waits while another job for it runs, and a job for another entity runs alongside",
	refreshing,
	function* ({ attempts, enqueue, job, untilAttempts }) {
		expect(yield* attempts(Gated)).toStrictEqual(["refresh 42"]);

		yield* enqueue("app", Gated, reconcile(42), { as: "reconcile 42" });
		yield* enqueue("app", Gated, reconcile(99), { as: "reconcile 99" });
		yield* untilAttempts(Gated, 2);

		yield* outcomes([
			["attempts", () => attempts(Gated), ["refresh 42", "reconcile 99"]],
			["reconcile 42", () => job("reconcile 42"), expect.objectContaining({ singletonKey: '[["pullRequestId","number","42"]]', state: "created" })],
		]);
	},
);

database.it(
	"the waiting job for an entity runs once the running one finishes, never alongside it",
	[...refreshing, enqueued(Gated, reconcile(42), { as: "reconcile 42" })],
	function* ({ attempts, job, mostRunningAtOnce, open, untilJob }) {
		expect(yield* job("reconcile 42")).toMatchObject({ state: "created" });

		yield* open("release");
		yield* untilJob("reconcile 42", "completed");

		yield* outcomes([
			["attempts", () => attempts(Gated), ["refresh 42", "reconcile 42"]],
			["most running at once", () => mostRunningAtOnce(Gated), 1],
		]);
	},
);

const Retried = pullRequestQueue({ retryBackoff: false, retryDelay: 3600, retryLimit: 1 });

database.it(
	"the next job for an entity runs while an earlier job for it waits to retry or was dead-lettered",
	[
		running("app", [pullRequestWorker(Retried, { reconcile: "succeeds", refresh: { fails: "Provider unavailable" } })]),
		enqueued(Retried, refresh(42), { as: "refresh 42" }),
		reached("refresh 42", "retry"),
		enqueued(Retried, refresh(99), { as: "refresh 99", retryLimit: 0 }),
		reached("refresh 99", "failed"),
	],
	function* ({ attempts, enqueue, untilJob }) {
		expect(yield* attempts(Retried)).toStrictEqual(["refresh 42", "refresh 99"]);

		for (const id of [42, 99]) {
			yield* enqueue("app", Retried, reconcile(id), { as: `reconcile ${id}` });
			yield* untilJob(`reconcile ${id}`, "completed");
		}

		expect(yield* attempts(Retried)).toStrictEqual(["refresh 42", "refresh 99", "reconcile 42", "reconcile 99"]);
	},
);
