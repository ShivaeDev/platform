import { fileURLToPath } from "node:url";
import type { TestProjectConfiguration } from "vitest/config";
import { TestSequencer } from "#ci/adapters/TestSequencer.ts";
import { testPackages } from "#ci/testPackages.ts";
import { changedFiles } from "#test/adapters/changedFiles.ts";
import { namedProjects, sharedProjects, usesCommonConfig } from "#test/adapters/sharedProjects.ts";

const root = fileURLToPath(new URL("../../../", import.meta.url));

export async function workspace() {
	const packages = Map.groupBy(testPackages(root), ({ configFile }) => usesCommonConfig(root, configFile));
	const sharing = [`${root}script`, ...(packages.get(true) ?? []).map(({ directory }) => directory)];
	const projects: TestProjectConfiguration[] = await sharedProjects(root, sharing);
	for (const { configFile, directory, name } of packages.get(false) ?? []) {
		for (const project of await namedProjects(configFile)) {
			projects.push({ ...project, root: directory, test: { ...project.test, name: `${name}:${project.test.name}` } });
		}
	}
	return {
		cacheDir: `${root}.ci/vite`,
		root,
		test: {
			coverage: {
				// The project filter makes every package a coverage root, and Vitest matches a file against these globs relative to its project: a package, or the repository for the shared projects.
				allowExternal: true,
				exclude: ["**/*.d.ts", "**/*.test.*", "**/*.spec.*", "**/test-support/**"],
				include: ["src/**/*.{ts,tsx}", "{examples,packages}/*/src/**/*.{ts,tsx}"],
				provider: "v8" as const,
				reporter: ["lcov", "text-summary"],
				reportOnFailure: true,
				reportsDirectory: `${root}.ci/coverage`,
			},
			experimental: { vcsProvider: changedFiles(root) },
			// `--changed` follows imports, so a file that tests reach in another way runs every test: any file that is not a module or prose, a config, and what tests read by path or run under.
			forceRerunTriggers: [
				"!**/*.{md,ts,tsx}",
				"**/*.config.*",
				`${root}{examples/starter,packages/{create-app,skills,vitest-rerun},script}/**/!(*.spec|*.test).{md,ts,tsx}`,
				`${root}packages/quality/src/{TestOutput,adapters/testProjects,equalityTesters}.ts`,
			],
			project: ["*:unit", "*:pure", "*:dom", "*:heavy"],
			projects,
			sequence: { sequencer: TestSequencer },
		},
	};
}
