import { Effect } from "effect";
import type { Workspace } from "#ci/test-support/workspace.ts";
import { workspaceCoverage } from "#ci/test-support/workspaceCoverage.ts";
import { testPackages } from "#ci/testPackages.ts";

export function verbs(engine: Workspace) {
	return {
		addExample: (name: string) => engine.workspace.example(name),
		configure: (zone: string, name: string) => engine.workspace.configured(zone, name),
		discover: () => testPackages(engine.workspace.root).map((pkg) => pkg.name),
		readCoverage: workspaceCoverage,
		shard: (index: number, count: number, discovery: "as found" | "reversed" = "as found") => {
			const { vitest } = engine;
			return vitest === undefined
				? Effect.die("Declare the recordedSeconds trait before splitting tests into shards")
				: Effect.promise(() => vitest.shard(index, count, discovery === "reversed"));
		},
	};
}
