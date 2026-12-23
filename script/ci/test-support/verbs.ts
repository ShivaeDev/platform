import { relative, resolve } from "node:path";
import { Effect } from "effect";
import type { Workspace } from "#ci/test-support/workspace.ts";
import { testPackages } from "#ci/testPackages.ts";
import { testsReading } from "#test/adapters/changedFiles.ts";

const REPOSITORY = `${resolve(import.meta.dirname, "../../..")}/`;

export function verbs(engine: Workspace) {
	return {
		addExample: (name: string) => engine.workspace.example(name),
		configure: (zone: string, name: string) => engine.workspace.configured(zone, name),
		discover: () => testPackages(engine.workspace.root).map((pkg) => pkg.name),
		// Asks for this repository itself, because the table names its real folders.
		selectedFor: (file: string) => {
			const selected = testsReading(REPOSITORY, `${REPOSITORY}${file}`).map((path) => relative(REPOSITORY, path));
			return selected.includes(file) ? file : [...new Set(selected.map((path) => path.split("/").slice(0, 2).join("/")))];
		},
		shard: (index: number, count: number, discovery: "as found" | "reversed" = "as found") => {
			const { vitest } = engine;
			return vitest === undefined
				? Effect.die("Declare the recordedSeconds trait before splitting tests into shards")
				: Effect.promise(() => vitest.shard(index, count, discovery === "reversed"));
		},
	};
}
