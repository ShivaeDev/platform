import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Effect } from "effect";
import type { CommandResult } from "@shivaedev/command/runCommand.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { services } from "#services.ts";
import { runQuality } from "#testing/adapters/cli.ts";
import { qualityTree } from "#testing/adapters/qualityTree.ts";
import { config, removeSeededTrees } from "#testing/adapters/tree.ts";

interface AsciiFixStory {
	answer: CommandResult | undefined;
	readonly root: string;
}

export const asciiFix = storyKit({
	create: () =>
		Effect.gen(function* () {
			yield* Effect.addFinalizer(() => Effect.sync(removeSeededTrees));
			const root = yield* qualityTree([
				config(
					'{ sources: ["."], rules: { "files/ascii": { options: { files: ["text.txt"], forbidden: [{ codePoint: 0x20_1c, replacement: \'"\' }, { codePoint: 0x20_1d, replacement: \'"\' }, { codePoint: 0x20_26, replacement: "..." }, { range: [0x20_0b, 0x20_0b], replacement: "" }, { range: [0xfe_ff, 0xfe_ff], replacement: "" }, { codePoint: 0x20_14, message: "Reword this without an em dash." }] } } } }',
				),
				{ content: "\uFEFF\u201Chello\u201D \u2026 hidden\u200B keep \u2192 Caf\u00e9 \u2014\n", path: "text.txt" },
			]);
			const engine: AsciiFixStory = { answer: undefined, root };
			return engine;
		}),
	inspect: ({ answer }) => ({ answer }),
	layer: services,
	name: "Quality ASCII fix",
	stages: ["repository"],
	verbs: (engine, story) => ({
		fix: () =>
			Effect.gen(function* () {
				story.tell("the author runs quality fix --rule files/ascii");
				const result = yield* runQuality(engine.root, "fix", "--rule", "files/ascii");
				engine.answer = result;
			}),
		message: () => Effect.succeed(engine.answer?.stdout ?? "quality has not run"),
		outcome: () =>
			Effect.sync(() => {
				if (engine.answer?.exitCode === 0) {
					return "passed";
				}
				if (engine.answer?.exitCode === 1) {
					return "rejected";
				}
				return "not run";
			}),
		source: () => Effect.sync(() => readFileSync(join(engine.root, "text.txt"), "utf8")),
	}),
});

export const charactersRecordedAsDebt = asciiFix.trait("repository", "the baseline covers every configured character", (engine) =>
	runQuality(engine.root, "baseline", "write", "--rule", "files/ascii").pipe(
		Effect.flatMap((result) => (result.exitCode === 0 ? Effect.void : Effect.die(new Error(result.stdout + result.stderr)))),
	),
);
