import { rmSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";
import { Config, Effect } from "effect";
import * as TestClock from "effect/testing/TestClock";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { services } from "#adapters/runMain.ts";
import { type TestProjectsOptions, testProjects } from "#adapters/testProjects.ts";
import { packageRoot, type SeedFile, seedTree } from "#testing/adapters/tree.ts";

interface TestRun {
	readonly output: string;
	readonly passed: boolean;
}

interface TestProjectsEngine {
	ci: string;
	readonly files: SeedFile[];
	run: TestRun | undefined;
}

const CONFIG: SeedFile = {
	content: `import { testProjects } from ${JSON.stringify(join(packageRoot, "src/adapters/testProjects.ts"))};\nexport default { test: testProjects() };\n`,
	path: "vitest.config.ts",
};

const PASSING_TEST: SeedFile = {
	content: 'import { it } from "vitest";\nit("passes", () => console.log("diagnostic from a passing test"));\n',
	path: "probe.test.ts",
};

function ran(engine: TestProjectsEngine): TestRun {
	if (engine.run === undefined) {
		throw new Error("Run the tests before reading their output");
	}
	return engine.run;
}

export const vitestProjectsStory = storyKit({
	create: (): TestProjectsEngine => ({ ci: "", files: [PASSING_TEST], run: undefined }),
	layer: services,
	name: "Test projects",
	stages: ["files", "environment"],
	verbs: (engine, story) => ({
		configuredWorkers: (options: TestProjectsOptions) =>
			Effect.sync(() => {
				story.tell(`the author configures test projects with ${JSON.stringify(options)}`);
				try {
					return testProjects(options).maxWorkers;
				} catch (error) {
					return `rejected: ${error instanceof Error ? error.message : String(error)}`;
				}
			}),
		output: () => Effect.sync(() => ran(engine).output),
		result: () => Effect.sync(() => (ran(engine).passed ? "passed" : "failed")),
		runsTests: () =>
			Effect.gen(function* () {
				story.tell("the author runs the repository's tests with Vitest configured by testProjects()");
				const home = yield* Config.String("HOME");
				const path = yield* Config.String("PATH");
				const root = seedTree([CONFIG, ...engine.files]);
				symlinkSync(join(packageRoot, "node_modules"), join(root, "node_modules"), "dir");
				yield* Effect.addFinalizer(() => Effect.sync(() => rmSync(root, { force: true, recursive: true })));
				const result = yield* runCommand(
					process.execPath,
					["--conditions=@shivaedev/source", join(packageRoot, "node_modules/vitest/vitest.mjs"), "run", "--configLoader=native"],
					// Only PATH and HOME pass through: an inherited agent variable switches Vitest to its agent reporter, which hides passing logs whatever testProjects chooses.
					{ cwd: root, env: { "CI": engine.ci, "HOME": home, "PATH": path } },
				).pipe(Effect.timeout("30 seconds"), TestClock.withLive);
				engine.run = { output: `${result.stdout}${result.stderr}`, passed: result.exitCode === 0 };
			}),
	}),
});

export function ciEnvironment(value: string) {
	return vitestProjectsStory.trait("environment", `CI is ${JSON.stringify(value)}`, (engine) => {
		engine.ci = value;
	});
}

export function unitFiles(files: readonly SeedFile[], description: string) {
	return vitestProjectsStory.trait("files", description, (engine) => {
		engine.files.push(...files);
	});
}
