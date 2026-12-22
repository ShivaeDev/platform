import { Effect } from "effect";
import { planning } from "#ci/test-support/planning.ts";
import { vitestFixture } from "#ci/test-support/vitestFixture.ts";

export function testFiles(lastSeconds: Readonly<Record<string, number>>) {
	return planning.trait("workspace", `the last merge-queue run timed ${Object.keys(lastSeconds).length} of five test files`, function* (engine) {
		engine.vitest = yield* Effect.acquireRelease(
			Effect.promise(() => vitestFixture(lastSeconds)),
			(fixture) => Effect.promise(() => fixture.close()),
		);
	});
}
