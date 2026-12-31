import process from "node:process";
import { fileURLToPath } from "node:url";
import type { TestProjectConfiguration } from "vitest/config";
import { TestSequencer } from "#ci/adapters/TestSequencer.ts";
import { testPackages } from "#ci/testPackages.ts";
import { namedProjects, sharedProjects, usesCommonConfig } from "#test/adapters/sharedProjects.ts";
import { coverageFiles } from "#test/coverageFiles.ts";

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
				// The project filter makes every package a coverage root. Vitest matches a file against the globs relative to the first root that holds it, which is the repository.
				allowExternal: true,
				...coverageFiles(process.argv),
				provider: "v8" as const,
				reporter: ["lcovonly", "text-summary"],
				reportOnFailure: true,
				reportsDirectory: `${root}.ci/coverage`,
			},
			// By the one left out, or a project that a package adds would run nowhere on CI.
			project: ["!*:slow"],
			projects,
			sequence: { sequencer: TestSequencer },
		},
	};
}
