import { Effect } from "effect";
import { fixtureWorkspace } from "#ci/test-support/fixtureWorkspace.ts";
import type { vitestFixture } from "#ci/test-support/vitestFixture.ts";

export interface Workspace {
	vitest?: Awaited<ReturnType<typeof vitestFixture>>;
	readonly workspace: ReturnType<typeof fixtureWorkspace>;
}

export function workspace() {
	return Effect.acquireRelease(
		Effect.sync((): Workspace => ({ workspace: fixtureWorkspace() })),
		(engine) => Effect.sync(() => engine.workspace.close()),
	);
}
