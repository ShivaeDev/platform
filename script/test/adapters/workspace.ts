import { fileURLToPath, pathToFileURL } from "node:url";
import type { TestProjectConfiguration } from "vitest/config";
import type { testProjects } from "@shivaedev/quality/adapters/testProjects.ts";
import { TestSequencer } from "#ci/adapters/TestSequencer.ts";
import { testPackages } from "#ci/testPackages.ts";

const root = fileURLToPath(new URL("../../../", import.meta.url));

export async function workspace() {
	const projects: TestProjectConfiguration[] = [];
	for (const { configFile, directory, name } of [
		{ configFile: `${root}vitest.config.ts`, directory: `${root}script`, name: "orchestration" },
		...testPackages(root),
	]) {
		const { default: config }: { default: { test?: ReturnType<typeof testProjects> } } = await import(pathToFileURL(configFile).href);
		for (const project of config.test?.projects ?? []) {
			if (typeof project !== "object" || project === null || !("test" in project) || typeof project.test?.name !== "string") {
				throw new Error(`${configFile}: expected named inline test projects`);
			}
			projects.push({
				...project,
				extends: configFile,
				root: directory,
				test: {
					...project.test,
					name: `${name}:${project.test.name}`,
				},
			});
		}
	}
	return {
		cacheDir: `${root}.ci/vite`,
		root,
		test: {
			coverage: {
				// The project filter makes every package a coverage root, and Vitest matches a file against these globs relative to its package.
				allowExternal: true,
				exclude: ["**/*.d.ts", "**/*.test.*", "**/*.spec.*", "**/test-support/**"],
				include: ["src/**/*.{ts,tsx}"],
				provider: "v8" as const,
				reporter: ["lcov", "text-summary"],
				reportOnFailure: true,
				reportsDirectory: `${root}.ci/coverage`,
			},
			// `--changed` follows imports. A changed file that no import can name, or that tests also reach by its path or in a child process, runs every test.
			forceRerunTriggers: [
				"!**/*.{md,ts,tsx}",
				"**/{vite,vitest}.config.*",
				`${root}{.github,examples/starter,packages/skills,packages/vitest-rerun,patches,script}/**`,
				`${root}packages/quality/src/{TestOutput.ts,adapters/{*.config,testProjects}.ts}`,
			],
			project: ["*:unit", "*:pure", "*:dom", "*:heavy"],
			projects,
			sequence: { sequencer: TestSequencer },
		},
	};
}
