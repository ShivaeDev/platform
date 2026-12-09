import { existsSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";
import { Config, Effect } from "effect";
import * as TestClock from "effect/testing/TestClock";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { coverageArgs } from "#adapters/coverageArgs.ts";
import { services } from "#adapters/runMain.ts";
import { type TestProjectsOptions, testProjects } from "#adapters/testProjects.ts";
import { packageRoot, type SeedFile, seedTree } from "#testing/adapters/tree.ts";

interface TestRun {
	readonly junit: string | undefined;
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

const FAILING_TEST: SeedFile = {
	content: 'import { expect, it } from "vitest";\nit("fails", () => expect(1).toBe(2));\n',
	path: "failing.test.ts",
};

function ran(engine: TestProjectsEngine): TestRun {
	if (engine.run === undefined) {
		throw new Error("Run the tests before reading their output");
	}
	return engine.run;
}

const vitestRun = Effect.fn("VitestProjectsStory.vitestRun")(function* (
	engine: TestProjectsEngine,
	story: { tell: (line: string) => void },
	line: string,
	args: readonly string[],
) {
	story.tell(line);
	const home = yield* Config.String("HOME");
	const path = yield* Config.String("PATH");
	const root = seedTree([CONFIG, ...engine.files]);
	symlinkSync(join(packageRoot, "node_modules"), join(root, "node_modules"), "dir");
	yield* Effect.addFinalizer(() => Effect.sync(() => rmSync(root, { force: true, recursive: true })));
	const result = yield* runCommand(
		process.execPath,
		["--conditions=@shivaedev/source", join(packageRoot, "node_modules/vitest/vitest.mjs"), "run", "--configLoader=native", ...args],
		// Only PATH and HOME pass through: an inherited agent variable switches Vitest to its agent reporter, which hides passing logs whatever testProjects chooses.
		{ cwd: root, env: { "CI": engine.ci, "HOME": home, "PATH": path } },
	).pipe(Effect.timeout("30 seconds"), TestClock.withLive);
	const junit = join(root, "coverage/junit.xml");
	engine.run = {
		junit: existsSync(junit) ? readFileSync(junit, "utf8") : undefined,
		output: `${result.stdout}${result.stderr}`,
		passed: result.exitCode === 0,
	};
});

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
		failedTestFile: () =>
			Effect.sync(() => {
				const junit = ran(engine).junit;
				if (junit === undefined) {
					return "no coverage/junit.xml";
				}
				const failed = [...junit.matchAll(/<testcase\b(?<attributes>[^>]*)>\s*<failure\b/gu)].map((match) => match.groups?.attributes ?? "");
				return failed.map((attributes) => /\bfile="(?<file>[^"]*)"/u.exec(attributes)?.groups?.file ?? "no file attribute").join(", ");
			}),
		output: () => Effect.sync(() => ran(engine).output),
		result: () => Effect.sync(() => (ran(engine).passed ? "passed" : "failed")),
		runsTests: () => vitestRun(engine, story, "the author runs the repository's tests with Vitest configured by testProjects()", []),
		runsTestsInOneWorker: () =>
			vitestRun(engine, story, "the author runs the repository's tests with Vitest configured by testProjects() on one worker", ["--maxWorkers=1"]),
		runsTestsWithCiCoverage: () =>
			vitestRun(engine, story, "quality ci --coverage runs the repository's tests with its coverage and JUnit arguments", coverageArgs),
	}),
});

export const failingTest = vitestProjectsStory.trait("files", "the repository has a failing test in failing.test.ts", (engine) => {
	engine.files.push(FAILING_TEST);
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
