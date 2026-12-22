import { join } from "node:path";
import process from "node:process";
import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Config, Console, Effect, FileSystem } from "effect";
import { applyRelease } from "@shivaedev/releases/applyRelease.ts";
import { githubLayer } from "#lib/githubLayer.ts";
import { compareRelease } from "#release/compare.ts";
import { frozenPasses } from "#release/frozenPasses.ts";
import { git as releaseGit } from "#release/git.ts";
import { releaseGitHub } from "#release/gitHub.ts";
import { planPullRequest } from "#release/planPullRequest.ts";
import { releasePrSummary } from "#release/prSummary.ts";
import config from "#release-config";

export const maintainPullRequest = Effect.fn("Release.maintainPullRequest")(function* (root: string, github: ReturnType<typeof releaseGitHub>) {
	function git(...args: readonly string[]) {
		return releaseGit(root, ...args);
	}
	const { pull, head, hold } = yield* github.snapshot();
	if (hold !== undefined && (yield* frozenPasses(root, head))) {
		return `held: ${hold}`;
	}
	yield* git("switch", "-C", "release/next", "origin/main");
	const plan = yield* planPullRequest(root);
	if (plan.releases.length === 0) {
		if (pull !== undefined) {
			yield* github.close(pull.number);
		}
		return "empty";
	}
	const main = yield* git("rev-parse", "origin/main");
	const standing = yield* compareRelease(root, head);
	const sameBase = standing?.base === main;
	// Midnight alone must not replace a release: a rerun on the same main keeps the date it already carries.
	yield* applyRelease(root, config, sameBase ? standing.date : undefined);
	yield* (yield* FileSystem.FileSystem).writeFileString(join(root, ".changeset/release-base"), `${main}\n`);
	yield* git("add", "--all");
	const { title, body } = yield* releasePrSummary(plan);
	if (sameBase && standing.tree === (yield* git("write-tree"))) {
		yield* git("reset", "--hard", head);
		if (pull === undefined) {
			yield* github.save(undefined, title, body);
		}
		return "unchanged";
	}
	yield* git("commit", "-m", title);
	yield* git("push", `--force-with-lease=refs/heads/release/next:${head}`, "origin", "HEAD:refs/heads/release/next");
	yield* github.save(pull?.number, title, body);
	return "updated";
});

if (import.meta.main) {
	NodeRuntime.runMain(
		Effect.gen(function* () {
			const repository = yield* Config.String("GITHUB_REPOSITORY");
			const result = yield* maintainPullRequest(process.cwd(), releaseGitHub(repository));
			yield* Console.log(`Release PR: ${result}`);
		}).pipe(Effect.provide(githubLayer), Effect.provide(NodeServices.layer)),
	);
}
