import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { NodeServices } from "@effect/platform-node";
import { Effect } from "effect";
import { runQuality } from "@shivaedev/quality/testing/adapters/cli.ts";
import { git } from "@shivaedev/quality/testing/adapters/git.ts";
import { commits, hookRepository, hookText, withWorktree, writes } from "@shivaedev/quality/testing/adapters/hookRepository.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

export const appSetup = storyKit({
	create: () =>
		Effect.acquireRelease(
			Effect.map(hookRepository(), (repository) => ({ cwd: repository.root, repository })),
			({ repository }) => Effect.sync(() => rmSync(repository.root, { force: true, recursive: true })),
		),
	layer: NodeServices.layer,
	name: "application setup",
	stages: ["repository"],
	verbs: (engine, story) => ({
		commitsUnformatted: Effect.fn("AppSetup.commitsUnformatted")(function* () {
			story.tell("the author commits src/full.ts, which Biome would format");
			writes(engine.cwd, "src/full.ts", "export function full(): number {\nreturn 1;\n}\n");
			yield* git(engine.cwd, "add", "--", "src/full.ts");
			const { exitCode, stderr } = yield* commits(engine.cwd, "Checked");
			return exitCode !== 0 && stderr.includes("quality: pre-commit failed: Biome on the staged files.") ? "stopped by Biome" : stderr;
		}),
		hook: () => Effect.sync(() => (hookText(engine.repository)?.includes("Installed by @shivaedev/quality") ? "quality's" : "none")),
		removesGit: () => Effect.sync(() => rmSync(join(engine.repository.root, ".git"), { recursive: true })),
		setsUp: () => {
			story.tell("the author runs quality setup");
			return Effect.map(runQuality(engine.cwd, "setup"), ({ exitCode, stderr }) => (exitCode === 0 ? "passed" : stderr));
		},
	}),
});

export const enclosedApp = appSetup.trait("repository", "the application is a folder of another repository", (engine) => {
	engine.cwd = join(engine.repository.root, "application");
	mkdirSync(engine.cwd);
});

export const worktreeApp = appSetup.trait("repository", "the application is a linked worktree", function* (engine) {
	engine.cwd = yield* withWorktree(engine.repository, "application", join(engine.repository.root, "linked"));
});
