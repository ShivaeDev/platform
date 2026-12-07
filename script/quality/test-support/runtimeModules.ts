import { Effect } from "effect";
import { importsRuntime } from "@shivaedev/quality/rules/imports/runtime.ts";
import { removeSeededTrees, type SeedFile, seedTree } from "@shivaedev/quality/testing/adapters/tree.ts";
import { findingsIn } from "@shivaedev/quality/testing/scanned.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

export const runtimeModules = storyKit({
	*create() {
		yield* Effect.addFinalizer(() => Effect.sync(removeSeededTrees));
		return { root: seedTree([]) };
	},
	name: "module runtime boundaries",
	stages: ["source"],
	verbs: (engine, story) => ({
		check: Effect.fn("RuntimeModules.check")(function* () {
			story.tell("check the module's imports with Quality's runtime policy");
			const findings = yield* Effect.orDie(findingsIn(importsRuntime, undefined, engine.root));
			return findings.map(({ file, subject }) => ({ file, subject }));
		}),
	}),
});

export function moduleFiles(files: readonly SeedFile[]) {
	return runtimeModules.trait("source", "a repository contains foundation and module sources", (engine) => {
		engine.root = seedTree(files);
	});
}
