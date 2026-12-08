import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { NodeServices } from "@effect/platform-node";
import { Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { storyKit } from "#server/storyKit.ts";

const packageDirectory = fileURLToPath(new URL("../..", import.meta.url));

export const compilerStory = storyKit({
	create: (): { output: string; status: number | null } => ({ output: "", status: null }),
	layer: NodeServices.layer,
	name: "story kit compiler",
	stages: [],
	verbs: (engine, story) => ({
		compile: () =>
			Effect.gen(function* () {
				story.tell("compile the invalid story kits");
				const result = yield* runCommand(
					join(packageDirectory, "node_modules", ".bin", "tsc"),
					["-p", "src/test-support/compiler-fixtures/tsconfig.json", "--pretty", "false", "--noErrorTruncation"],
					{ cwd: packageDirectory },
				);
				engine.output = result.stdout + result.stderr;
				engine.status = result.exitCode;
			}),
		diagnostics: (fixture: string) =>
			Effect.sync(() =>
				engine.output
					.split(/(?=^src\/test-support\/compiler-fixtures\/)/mu)
					.filter((message) => message.startsWith(`src/test-support/compiler-fixtures/${fixture}.ts(`))
					.join("\n"),
			),
		output: () => Effect.sync(() => engine.output),
		status: () => Effect.sync(() => engine.status),
	}),
});
