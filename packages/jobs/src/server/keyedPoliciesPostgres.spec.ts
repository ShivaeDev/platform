import { DateTime } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { accountSyncQueue, sync, TURNED_ON_AT, turnedOnSyncQueue } from "#test/accountSyncQueue.ts";
import { database } from "#test/postgres/database.ts";
import { enqueued, running, waiting } from "#test/postgres/traits.ts";
import { worker } from "#test/workers.ts";

const ALICE_KEY = '[["account","string","alice"]]';

for (const policy of ["short", "stately", "exclusive"] as const) {
	const Syncs = accountSyncQueue(policy);
	const aliceWaits = [running("app", [Syncs]), enqueued(Syncs, sync("alice"), { as: "alice's first sync" })];

	database.it(
		`a ${policy} queue keyed by account does not enqueue a second sync for alice while her first waits`,
		aliceWaits,
		function* ({ answered, enqueue }) {
			yield* enqueue("app", Syncs, sync("alice"), { as: "alice's second sync" });

			expect(yield* answered()).toBe("nothing");
		},
	);

	database.it(
		`a ${policy} queue keyed by account enqueues bob's sync under his own key while alice's waits`,
		aliceWaits,
		function* ({ answered, enqueue, job }) {
			yield* enqueue("app", Syncs, sync("bob"), { as: "bob's sync" });

			yield* outcomes([
				["enqueue answer", () => answered(), "bob's sync"],
				["bob's sync", () => job("bob's sync"), expect.objectContaining({ singletonKey: '[["account","string","bob"]]', state: "created" })],
				["alice's first sync", () => job("alice's first sync"), expect.objectContaining({ singletonKey: ALICE_KEY, state: "created" })],
			]);
		},
	);
}

const Stately = accountSyncQueue("stately");

database.it(
	"a stately queue keyed by account runs alice's next sync only after her running one, while bob's runs alongside",
	[
		running("app", [worker(Stately, { waitsFor: "release" })]),
		enqueued(Stately, sync("alice"), { as: "alice's first sync" }),
		waiting("release", "alice's first sync runs and waits at the release gate"),
	],
	function* ({ attempts, enqueue, job, pollNow, untilAttempts }) {
		yield* enqueue("app", Stately, sync("alice"), { as: "alice's second sync" });
		yield* pollNow("app", Stately);
		yield* enqueue("app", Stately, sync("bob"), { as: "bob's sync" });
		yield* pollNow("app", Stately);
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
const turnedOnKey = `[["account","string","alice"],["turnedOnAt","DateTime","${TURNED_ON_AT}"]]`;

database.it(
	`a sync keyed on when alice turned syncing on stores that instant as ${TURNED_ON_AT}`,
	[running("app", [TurnedOn])],
	function* ({ enqueue, job }) {
		yield* enqueue("app", TurnedOn, sync("alice"), { as: "alice's sync" });

		expect(yield* job("alice's sync")).toMatchObject({ singletonKey: turnedOnKey });
	},
);

database.it(
	"a second sync for the instant alice turned syncing on, written with a +01:00 offset, is not enqueued",
	[running("app", [TurnedOn]), enqueued(TurnedOn, sync("alice"), { as: "alice's first sync" })],
	function* ({ answered, enqueue }) {
		yield* enqueue("app", TurnedOn, sync("alice", DateTime.makeUnsafe("2026-03-01T10:30:00+01:00")), { as: "alice's second sync" });

		expect(yield* answered()).toBe("nothing");
	},
);

database.it(
	"a sync for a later instant alice turned syncing on is enqueued while her first waits",
	[running("app", [TurnedOn]), enqueued(TurnedOn, sync("alice"), { as: "alice's first sync" })],
	function* ({ answered, enqueue }) {
		yield* enqueue("app", TurnedOn, sync("alice", DateTime.makeUnsafe("2026-03-01T09:30:00.001Z")), { as: "alice's later sync" });

		expect(yield* answered()).toBe("alice's later sync");
	},
);
