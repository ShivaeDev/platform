import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { services } from "#services.ts";
import { answerOf, type CliAnswer, cliVerbs } from "#test/cliAnswers.ts";
import { qualityArgs, runQuality } from "#testing/adapters/cli.ts";
import { branchOff } from "#testing/adapters/git.ts";
import { qualityTree } from "#testing/adapters/qualityTree.ts";
import { config, removeSeededTrees } from "#testing/adapters/tree.ts";

interface Adoption {
	answer: CliAnswer | undefined;
	readonly root: string;
}

export const adoption = storyKit({
	*create() {
		yield* Effect.addFinalizer(() => Effect.sync(removeSeededTrees));
		const root = yield* qualityTree([
			config('{ sources: ["src"] }'),
			{ content: "export function value() { return 1; }", path: "src/value.ts" },
			{ content: JSON.stringify({ scripts: { baseline: `node ${qualityArgs(["baseline"]).join(" ")}` }, type: "module" }), path: "package.json" },
		]);
		const engine: Adoption = { answer: undefined, root };
		return engine;
	},
	inspect: ({ answer }) => ({ answer }),
	layer: services,
	name: "Quality adoption",
	stages: ["repository"],
	verbs: (engine, story) => {
		const cli = cliVerbs(engine, story.tell);
		return {
			fix: (rule: string) => cli.runs("fix", "--rule", rule),
			gate: () => Effect.map(cli.runs("lint"), (answer) => answer.outcome),
			outcome: cli.outcome,
			recordedDebt: () => Effect.sync(() => readFileSync(join(engine.root, "quality-baseline.jsonl"), "utf8")),
			recordsThroughBaselineScript: Effect.fn("Adoption.recordsThroughBaselineScript")(function* (rule: string) {
				story.tell(`the app runs pnpm baseline write --rule ${rule}`);
				engine.answer = answerOf(yield* runCommand("pnpm", ["baseline", "write", "--rule", rule], { cwd: engine.root }));
				return engine.answer;
			}),
			stderr: cli.stderr,
		};
	},
});

function recordDebt(root: string) {
	return runQuality(root, "baseline", "write").pipe(
		Effect.flatMap((result) => (result.exitCode === 0 ? Effect.void : Effect.die(new Error(result.stdout + result.stderr)))),
	);
}

export const newRuleDebt = adoption.trait("repository", "the upgrade finds a TODO above the existing baseline", function* (engine) {
	yield* recordDebt(engine.root);
	yield* branchOff(engine.root);
	writeFileSync(join(engine.root, "src/value.ts"), `// TODO: finish the feature\n${readFileSync(join(engine.root, "src/value.ts"), "utf8")}`);
});
