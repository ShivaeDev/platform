import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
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

advisoryLocks.it("psql meets a text key under its hash", [holderHolds("job 1")], function* ({ rawSqlCallerTries }) {
	expect(yield* rawSqlCallerTries("hashtextextended")).toBe("already held");
});

advisoryLocks.it("psql meets a bigint key as it is", [holderHolds(9_223_372_036_854_775_807n)], function* ({ rawSqlCallerTries }) {
	expect(yield* rawSqlCallerTries("bigint")).toBe("already held");
});

advisoryLocks.it("a lock outside a transaction is refused, because nothing would release it", [], function* ({ lockOutsideTransaction }) {
	yield* outcomes([
		["a text key", () => lockOutsideTransaction("job 1"), "failed with advisory lock outside transaction"],
		["a bigint key", () => lockOutsideTransaction(1n), "failed with advisory lock outside transaction"],
	]);
});
