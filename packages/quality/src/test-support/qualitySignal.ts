import { Effect } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { services } from "#adapters/runMain.ts";
import { signalVerbs, startedQuality } from "#test/startedQuality.ts";
import { defaultTree, linkEffect, removeSeededTrees } from "#testing/adapters/tree.ts";

export const qualitySignal = storyKit({
	*create() {
		yield* Effect.addFinalizer(() => Effect.sync(removeSeededTrees));
		const root = defaultTree({
			content: `import { MessageChannel } from "node:worker_threads";
import { Effect } from "effect";
import { defineRule } from "@shivaedev/quality/rule.ts";
export default {
local: [defineRule({
	id: "local/wait",
	description: "Waits for interruption.",
	check: () => Effect.callback(() => {
		const { port1, port2 } = new MessageChannel();
		port1.on("message", () => {});
		console.log("local rule ready");
		return Effect.sync(() => {
			port1.close();
			port2.close();
			console.log("local rule aborted");
		});
	})
})], sources: ["src"]
}`,
			path: "quality.config.ts",
		});
		linkEffect(root);
		return yield* startedQuality(root, ["lint"], "local rule ready");
	},
	inspect: (engine) => ({ output: engine.output, status: engine.state.status }),
	layer: services,
	name: "Quality executable signals",
	stages: [],
	verbs: (engine, story) => ({
		...signalVerbs(engine, story.tell),
		ruleAborted: () => Effect.sync(() => engine.output.stdout.includes("local rule aborted")),
	}),
});
