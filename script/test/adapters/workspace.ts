import process from "node:process";
import { fileURLToPath } from "node:url";
import { TestSequencer } from "#ci/adapters/TestSequencer.ts";
import { testPackages } from "#ci/testPackages.ts";
import { SHARED, workspaceProjects } from "#test/adapters/workspaceProjects.ts";
import { coverageFiles } from "#test/coverageFiles.ts";

const root = fileURLToPath(new URL("../../../", import.meta.url));

export async function workspace() {
	return {
		cacheDir: `${root}.ci/vite`,
		root,
		test: {
			coverage: {
				...coverageFiles(process.argv),
				provider: "v8" as const,
				reporter: ["lcovonly", "text-summary"],
				reportOnFailure: true,
				reportsDirectory: `${root}.ci/coverage`,
			},
			// By the one left out, or a project that a package adds would run nowhere on CI.
			project: ["!*:slow"],
			projects: await workspaceProjects(root, `${root}vitest.config.ts`, [{ directory: `${root}script`, name: SHARED }, ...testPackages(root)]),
			sequence: { sequencer: TestSequencer },
		},
	};
}
