import { Effect } from "effect";
import { expect } from "vitest";
import { heldLock } from "@shivaedev/test-sql/server/heldLock.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { advisoryXactLock } from "#advisoryXactLock.ts";
import { attempt } from "#test/outcome.ts";
import { sqlStory } from "#test/sqlStory.ts";
import { transact } from "#transact.ts";

const workers = sqlStory({
	name: "workers",
	repositories: Effect.all({}),
	tables: "",
	verbs: {
		holds: (job: string) => heldLock(advisoryXactLock(job)),
		locksOutsideTransaction: (job: string) => attempt(advisoryXactLock(job)),
		takes: (job: string) => Effect.as(transact(advisoryXactLock(job)), "taken"),
	},
});

workers.it("the second worker on a job waits until the first one's transaction ends", [], function* ({ takes, whileUncommitted }) {
	expect(yield* whileUncommitted(advisoryXactLock("job 1"), takes("job 1"))).toBe("taken");
});

workers.it("a worker on another job does not wait, and psql meets a key under its hash", [], function* ({ holds, sql, takes }) {
	yield* holds("job 1");

	yield* outcomes([
		["another job", () => takes("job 2"), "taken"],
		["psql", () => sql`select pg_try_advisory_xact_lock(hashtextextended('job 1', 0)) as free`, [{ free: false }]],
	]);
});

workers.it("a lock outside a transaction is refused, because nothing would release it", [], function* ({ locksOutsideTransaction }) {
	expect(yield* locksOutsideTransaction("job 1")).toBe(
		"died with advisoryXactLock needs a transaction, which holds the lock until it ends: run it inside transact()",
	);
});
