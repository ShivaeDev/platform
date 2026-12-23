import { expect } from "vitest";
import { advisoryLocks, holderHolds } from "#test/advisoryLocks.ts";

advisoryLocks.it(
	"the second worker on a job waits until the first one's transaction ends",
	[holderHolds("job 1")],
	function* ({ contenderEnding, contenderTakes, holderCommits }) {
		expect(yield* contenderTakes("job 1")).toBe("waiting");

		yield* holderCommits();

		expect(yield* contenderEnding()).toBe("acquired");
	},
);

advisoryLocks.it("a worker on another job does not wait", [holderHolds("job 1")], function* ({ contenderTakes }) {
	expect(yield* contenderTakes("job 2")).toBe("acquired");
});

advisoryLocks.it("psql meets a key under its hash", [holderHolds("job 1")], function* ({ rawSqlCallerTries }) {
	expect(yield* rawSqlCallerTries()).toBe("already held");
});

advisoryLocks.it("a lock outside a transaction is refused, because nothing would release it", [], function* ({ lockOutsideTransaction }) {
	expect(yield* lockOutsideTransaction("job 1")).toBe(
		"died with advisoryXactLock needs a transaction, which holds the lock until it ends: run it inside transact()",
	);
});
