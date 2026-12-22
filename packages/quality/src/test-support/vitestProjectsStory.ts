import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, symlinkSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { Config, Effect } from "effect";
import * as TestClock from "effect/testing/TestClock";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { coverageArgs } from "#adapters/coverageArgs.ts";
import { type TestProjectsOptions, testProjects } from "#adapters/testProjects.ts";
import { services } from "#services.ts";
import { answers, coveredFiles, projectFiles } from "#test/vitestReports.ts";
import { packageRoot, type SeedFile, seedTree } from "#testing/adapters/tree.ts";

interface TestRun {
	readonly junit: string | undefined;
	readonly output: string;
	readonly passed: boolean;
	readonly root: string;
	readonly stdout: string;
}

interface TestProjectsEngine {
	ci: string;
	readonly files: SeedFile[];
	readonly installed: string[];
	options: string;
	run: TestRun | undefined;
}

function configFile(options: string): SeedFile {
	return {
		content: `import { testProjects } from ${JSON.stringify(join(packageRoot, "src/adapters/testProjects.ts"))};\nexport default { test: testProjects(${options}) };\n`,
		path: "vitest.config.ts",
	};
}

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
	command = "run",
) {
	story.tell(line);
	const home = yield* Config.String("HOME");
	const path = yield* Config.String("PATH");
	const root = realpathSync(seedTree([configFile(engine.options), ...engine.files]));
	for (const name of engine.installed) {
		mkdirSync(dirname(join(root, "node_modules", name)), { recursive: true });
		symlinkSync(realpathSync(join(packageRoot, "node_modules", name)), join(root, "node_modules", name), "dir");
	}
	yield* Effect.addFinalizer(() => Effect.sync(() => rmSync(root, { force: true, recursive: true })));
	const result = yield* runCommand(
		process.execPath,
		[join(packageRoot, "node_modules/vitest/vitest.mjs"), command, "--configLoader=native", ...args],
		// Only PATH and HOME pass through: an inherited agent variable switches Vitest to its agent reporter, which hides passing logs whatever testProjects chooses.
		{ cwd: root, env: { "CI": engine.ci, "HOME": home, "NODE_OPTIONS": "--conditions=@shivaedev/source", "PATH": path } },
	).pipe(Effect.timeout("30 seconds"), TestClock.withLive);
	const junit = join(root, "coverage/junit.xml");
	engine.run = {
		junit: existsSync(junit) ? readFileSync(junit, "utf8") : undefined,
		output: `${result.stdout}${result.stderr}`,
		passed: result.exitCode === 0,
		root,
		stdout: result.stdout,
	};
});

export const vitestProjectsStory = storyKit({
	create: (): TestProjectsEngine => ({ ci: "", files: [PASSING_TEST], installed: ["vitest"], options: "", run: undefined }),
	layer: services,
	name: "Test projects",
	stages: ["files", "environment"],
	verbs: (engine, story) => ({
		answers: () => Effect.sync(() => answers(ran(engine).root)),
		configuredWorkers: (options: TestProjectsOptions) =>
			Effect.sync(() => {
				story.tell(`the author configures test projects with ${JSON.stringify(options)}`);
				try {
					return testProjects(options).maxWorkers;
				} catch (error) {
					return `rejected: ${error instanceof Error ? error.message : String(error)}`;
				}
			}),
		coveredFiles: (directory: string) => Effect.sync(() => coveredFiles(ran(engine).root, directory)),
		failedTestFile: () =>
			Effect.sync(() => {
				const junit = ran(engine).junit;
				if (junit === undefined) {
					return "no coverage/junit.xml";
				}
				const failed = [...junit.matchAll(/<testcase\b(?<attributes>[^>]*)>\s*<failure\b/gu)].map((match) => match.groups?.attributes ?? "");
				return failed.map((attributes) => /\bfile="(?<file>[^"]*)"/u.exec(attributes)?.groups?.file ?? "no file attribute").join(", ");
			}),
		listsTests: (...args: readonly string[]) =>
			vitestRun(
				engine,
				story,
				`the author lists the test files of ${args.length === 0 ? "a run" : args.join(" ")}`,
				["--filesOnly", "--json", ...args],
				"list",
			),
		output: () => Effect.sync(() => ran(engine).output),
		projectFiles: () => Effect.sync(() => projectFiles(ran(engine).root, ran(engine).stdout)),
		result: () => Effect.sync(() => (ran(engine).passed ? "passed" : "failed")),
		runsTests: () =>
			vitestRun(engine, story, "the author runs the repository's tests with Vitest configured by testProjects()", [
				"--reporter=default",
				"--reporter=json",
				"--outputFile=report.json",
			]),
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

export function configuredWith(options: string) {
	return vitestProjectsStory.trait("environment", `vitest.config.ts calls testProjects(${options})`, (engine) => {
		engine.options = options;
	});
}

export function installed(...names: readonly string[]) {
	return vitestProjectsStory.trait("environment", `the repository installs ${names.join(" and ")} beside Vitest`, (engine) => {
		engine.installed.push(...names);
	});
}

export function unitFiles(files: readonly SeedFile[], description: string) {
	return vitestProjectsStory.trait("files", description, (engine) => {
		engine.files.push(...files);
	});
}
