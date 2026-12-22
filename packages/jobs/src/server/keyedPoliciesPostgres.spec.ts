import { DateTime } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { accountSyncQueue, sync, turnedOnSyncQueue } from "#test/accountSyncQueue.ts";
import { database } from "#test/postgres/database.ts";
import { enqueued, running, waiting } from "#test/postgres/traits.ts";
import { worker } from "#test/workers.ts";

const ALICE_KEY = '[["account","string","alice"]]';

const Stately = accountSyncQueue("stately");
const keyed = [accountSyncQueue("short"), Stately, accountSyncQueue("exclusive")];

database.it(
	"a short, stately or exclusive queue keyed by account keeps alice's second sync out while her first waits, and takes bob's under his own key",
	[running("app", keyed), ...keyed.map((queue) => enqueued(queue, sync("alice"), { as: `alice's ${queue.name}` }))],
	function* ({ answered, enqueue, job }) {
		for (const queue of keyed) {
			yield* enqueue("app", queue, sync("alice"), { as: "alice's second sync" });
			expect(yield* answered()).toBe("nothing");

			yield* enqueue("app", queue, sync("bob"), { as: `bob's ${queue.name}` });
			expect(yield* job(`bob's ${queue.name}`)).toMatchObject({ singletonKey: '[["account","string","bob"]]', state: "created" });
		}
	},
);

database.it(
	"a stately queue keyed by account runs alice's next sync only after her running one, while bob's runs alongside",
	[
		running("app", [worker(Stately, { waitsFor: "release" })]),
		enqueued(Stately, sync("alice"), { as: "alice's first sync" }),
		waiting("release", "alice's first sync runs and waits at the release gate"),
	],
	function* ({ attempts, enqueue, job, untilAttempts }) {
		yield* enqueue("app", Stately, sync("alice"), { as: "alice's second sync" });
		yield* enqueue("app", Stately, sync("bob"), { as: "bob's sync" });
		yield* untilAttempts(Stately, 2);

		yield* outcomes([
			["attempts", () => attempts(Stately), ["alice's first sync", "bob's sync"]],
			["alice's second sync", () => job("alice's second sync"), expect.objectContaining({ singletonKey: ALICE_KEY, state: "created" })],
		]);
	},
);

const Fifo = accountSyncQueue("key_strict_fifo");

database.it(
	"a key_strict_fifo queue enqueues alice's sync under her account key without a send option",
	[running("app", [Fifo])],
	function* ({ answered, enqueue, job }) {
		yield* enqueue("app", Fifo, sync("alice"), { as: "alice's sync" });

		yield* outcomes([
			["enqueue answer", () => answered(), "alice's sync"],
			["alice's sync", () => job("alice's sync"), expect.objectContaining({ singletonKey: ALICE_KEY })],
		]);
	},
);

const TurnedOn = turnedOnSyncQueue();

database.it(
	"a sync keyed on when alice turned syncing on is stored once per instant, whatever offset it was written with",
	[running("app", [TurnedOn]), enqueued(TurnedOn, sync("alice"), { as: "alice's first sync" })],
	function* ({ answered, enqueue }) {
		yield* enqueue("app", TurnedOn, sync("alice", DateTime.makeUnsafe("2026-03-01T10:30:00+01:00")), { as: "the same instant" });
		expect(yield* answered()).toBe("nothing");

		yield* enqueue("app", TurnedOn, sync("alice", DateTime.makeUnsafe("2026-03-01T09:30:00.001Z")), { as: "a millisecond later" });
		expect(yield* answered()).toBe("a millisecond later");
	},
);
