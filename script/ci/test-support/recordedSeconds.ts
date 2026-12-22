import { Effect } from "effect";
import { planning } from "#ci/test-support/planning.ts";
import { vitestFixture } from "#ci/test-support/vitestFixture.ts";

export function recordedSeconds(seconds: Readonly<Record<string, number>>) {
	return planning.trait("workspace", `the last merge-queue run timed ${Object.keys(seconds).length} of five test files`, function* (engine) {
		engine.vitest = yield* Effect.acquireRelease(
			Effect.promise(() => vitestFixture(seconds)),
			(fixture) => Effect.promise(() => fixture.close()),
		);
	});
}
