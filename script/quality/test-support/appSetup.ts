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
		commit: () => {
			story.tell("commit the application");
			return commits(engine.cwd, "Checked");
		},
		hook: () => hookText(engine.repository),
		setup: () => {
			story.tell("set up the application's quality hook");
			return runQuality(engine.cwd, "setup");
		},
	}),
});

export const stagesUnformatted = appSetup.trait("repository", "the author stages src/full.ts, which Biome would format", function* (engine) {
	writes(engine.repository.root, "src/full.ts", "export function full(): number {\nreturn 1;\n}\n");
	yield* git(engine.repository.root, "add", "--", "src/full.ts");
});

export const unversionedApp = appSetup.trait("repository", "the application has no Git repository", (engine) => {
	rmSync(join(engine.repository.root, ".git"), { recursive: true });
});

export const enclosedApp = appSetup.trait("repository", "the application is inside another repository", (engine) => {
	engine.cwd = join(engine.repository.root, "application");
	mkdirSync(engine.cwd);
});

export const worktreeApp = appSetup.trait("repository", "the application is a linked worktree", function* (engine) {
	engine.cwd = yield* withWorktree(engine.repository, "application", join(engine.repository.root, "linked"));
});
