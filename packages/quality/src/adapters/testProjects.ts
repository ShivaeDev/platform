import { fileURLToPath } from "node:url";
import { Effect } from "effect";
import { defaultExclude, type TestUserConfig } from "vitest/config";
import { loadedByNode } from "#loadedByNode.ts";
import type { Environment } from "#naming/testName.ts";
import { TestOutput } from "#TestOutput.ts";

const EXTENSION = "?(c|m)[jt]s?(x)";

const TYPECHECK_ALONE = `**/typecheck.test.${EXTENSION}`;

function named(environment?: Environment): string {
	return environment === undefined ? `**/*.@(test|spec).${EXTENSION}` : `**/*.${environment}.@(test|spec).${EXTENSION}`;
}

function excluding(...patterns: readonly string[]): string[] {
	return [...defaultExclude, "**/.worktrees/**", named("typecheck"), TYPECHECK_ALONE, ...patterns];
}

const POSTGRES_CONNECTIONS = 80;
const CONNECTIONS_PER_WORKER = 14;
const SERVER_START_ON_A_BUSY_RUNNER = 30_000;

export function testProjects(): TestUserConfig {
	const equalityTesters = fileURLToPath(import.meta.resolve("#equalityTesters.ts"));
	const pageImportGuard = fileURLToPath(import.meta.resolve("#adapters/pageImportGuard.config.ts"));
	const servedFromOutsideTheWorkspace = [equalityTesters];
	const output = Effect.runSync(TestOutput.pipe(Effect.provide(TestOutput.layer)));
	return {
		// Re-evaluating every shared module once per file cost Tally's suite about a third of its wall time; forks still give each worker its own process.
		isolate: false,
		maxWorkers: Math.floor(POSTGRES_CONNECTIONS / CONNECTIONS_PER_WORKER),
		project: ["unit", "pure", "dom", "heavy"],
		projects: [
			// Coverage reads a file that no test loads through the first project, and only Vite can read the JSX in one.
			{
				extends: true,
				test: {
					environment: "node",
					exclude: excluding(),
					include: [named("unit")],
					name: "pure",
					setupFiles: [fileURLToPath(import.meta.resolve("#adapters/unitIoGuard.config.ts"))],
				},
			},
			{
				extends: true,
				test: {
					...loadedByNode,
					environment: "node",
					exclude: excluding(named("dom"), named("slow"), named("unit"), named("heavy")),
					include: [named()],
					name: "unit",
					setupFiles: [pageImportGuard],
				},
			},
			{
				extends: true,
				server: { fs: { allow: servedFromOutsideTheWorkspace } },
				test: {
					environment: fileURLToPath(import.meta.resolve("#adapters/domEnvironment.config.ts")),
					exclude: excluding(named("slow")),
					include: [named("dom")],
					name: "dom",
				},
			},
			{
				extends: true,
				test: {
					...loadedByNode,
					environment: "node",
					exclude: excluding(),
					include: [named("heavy")],
					maxWorkers: 1,
					name: "heavy",
					sequence: { groupOrder: 1 },
					setupFiles: [pageImportGuard],
				},
			},
			{ extends: true, test: { environment: "node", exclude: excluding(), include: [named("slow")], name: "slow" } },
		],
		setupFiles: [equalityTesters],
		...output,
		testTimeout: SERVER_START_ON_A_BUSY_RUNNER,
	};
}
