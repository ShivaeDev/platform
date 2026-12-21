import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Effect } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { services } from "#adapters/runMain.ts";
import { ciApplication } from "#test/ciApplication.ts";
import { signalVerbs, startedQuality } from "#test/startedQuality.ts";
import { removeSeededTrees, seedTree } from "#testing/adapters/tree.ts";

export const ciSignal = storyKit({
	*create() {
		yield* Effect.addFinalizer(() => Effect.sync(removeSeededTrees));
		const root = seedTree([ciApplication({ lint: "exit 1", typecheck: "echo typecheck is waiting && sleep 60" })]);
		const started = yield* startedQuality(root, ["ci"], "typecheck is waiting");
		return { ...started, root };
	},
	inspect: (engine) => ({ output: engine.output, status: engine.state.status }),
	layer: services,
	name: "Quality ci whose lint failed and whose typecheck waits",
	stages: [],
	verbs: (engine, story) => ({
		...signalVerbs(engine, story.tell),
		// The steps' own output shares the stream.
		ownErrorLines: () => Effect.sync(() => engine.output.stderr.split("\n").filter((line) => line.startsWith("quality:"))),
		steps: () => Effect.sync(() => readFileSync(join(engine.root, "steps.txt"), "utf8")),
	}),
});
