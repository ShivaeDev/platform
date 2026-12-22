import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { Effect } from "effect";
import { runQuality } from "@shivaedev/quality/testing/adapters/cli.ts";
import { writes } from "@shivaedev/quality/testing/adapters/hookRepository.ts";
import { seedTree } from "@shivaedev/quality/testing/adapters/tree.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { seedCiApplication } from "#quality/test-support/seedCiApplication.ts";

export const appCi = storyKit({
	after: {
		application: (engine) => {
			writes(engine.root, "pnpm-workspace.yaml", "packages: []\n");
			seedCiApplication(engine.root, engine.expected);
			writes(
				engine.root,
				"package.json",
				JSON.stringify({
					private: true,
					scripts: Object.fromEntries(
						["lint", "typecheck", "build", "test"].map((name) => [
							name,
							`node -e "require('fs').appendFileSync('checks.log', '${name}\\n');"${name === "test" ? " && node --conditions=@shivaedev/source node_modules/vitest/vitest.mjs run --configLoader native" : ""}`,
						]),
					),
					type: "module",
				}),
			);
		},
	},
	create: () =>
		Effect.acquireRelease(
			Effect.sync(() => {
				const root = seedTree([]);
				return { expected: 6, root };
			}),
			({ root }) => Effect.sync(() => rmSync(root, { force: true, recursive: true })),
		),
	name: "application CI",
	stages: ["application"],
	verbs: (engine, story) => ({
		checks: () => Effect.sync(() => readFileSync(join(engine.root, "checks.log"), "utf8").trimEnd().split("\n")),
		coverage: (file: string) =>
			Effect.sync(() => {
				const path = join(engine.root, "coverage", file);
				return existsSync(path) ? readFileSync(path, "utf8") : "no report";
			}),
		runsCi: (...args: readonly string[]) => {
			story.tell(`the author runs quality ci ${args.join(" ")}`);
			return Effect.map(runQuality(engine.root, "ci", ...args), ({ exitCode, stderr, stdout }) => ({ exitCode, output: stdout + stderr }));
		},
	}),
});

export const failingTest = appCi.trait("application", "the application's Vitest test fails", (engine) => {
	engine.expected = 7;
});
