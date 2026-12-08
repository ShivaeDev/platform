import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Clock, Config, Effect, Exit, Fiber, Layer, Option } from "effect";
import { FetchHttpClient } from "effect/http";
import { GitHubConfig } from "@shivaedev/github/GitHubConfig.ts";
import { GitHubToken } from "@shivaedev/github/GitHubToken.ts";
import { GitHub } from "@shivaedev/github/github/service.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { checkPlatform } from "#release/check.ts";
import { compareRelease } from "#release/compare.ts";
import { releaseGitHub } from "#release/gitHub.ts";
import { maintainPullRequest } from "#release/maintainPullRequest.ts";
import { preparePublish } from "#release/preparePublish.ts";
import { publishNotes } from "#release/publishNotes.ts";
import { publishPackages } from "#release/publishPackages.ts";
import { commitHook } from "#release/test-support/commitHook.ts";
import { isolatedTools } from "#release/test-support/isolatedTools.ts";
import { releasePrApi } from "#release/test-support/prApi.ts";
import { releasePrRepository } from "#release/test-support/prRepository.ts";
import { foreignMachine, publishConfig, releaseRegistry } from "#release/test-support/registry.ts";

// The fake GitHub answers synchronously, so it reads the branch from the origin's loose ref: a push writes one, and the fixture turns automatic packing off.
function branchHead(origin: string) {
	const ref = join(origin, "refs/heads/release/next");
	return existsSync(ref) ? readFileSync(ref, "utf8").trim() : "";
}

const create = Effect.fn("ReleasePullRequest.create")(function* () {
	const repository = yield* releasePrRepository();
	const hook = yield* commitHook(repository.root);
	const registry = yield* releaseRegistry(repository.root);
	const api = releasePrApi(() => branchHead(repository.origin));
	const server = yield* api.serve;
	const context = yield* Layer.build(
		GitHub.layer.pipe(
			Layer.provide(
				Layer.mergeAll(FetchHttpClient.layer, GitHubToken.layer(Config.succeed(Option.none())), Layer.succeed(GitHubConfig)({ apiUrl: server.url })),
			),
		),
	);
	return { ...repository, api, context, github: releaseGitHub("example/workspace"), hook, registry, server };
});

export const releasePullRequest = storyKit({
	create,
	layer: isolatedTools,
	name: "Release pull request automation",
	stages: ["main"],
	verbs: ({ api, context, git, github, hook, root, pushMain, registry, server }) => {
		// GitHub orders runs and queue events by time; each recorded event happens a minute after the one before.
		let minutes = 0;
		function now() {
			minutes += 1;
			return new Date(Date.UTC(2026, 11, 7, 13, minutes)).toISOString();
		}
		const run = Effect.fn("ReleasePullRequest.run")(function* (date?: string) {
			const clock = yield* Clock.Clock;
			return yield* maintainPullRequest(root, github).pipe(
				Effect.provide(context),
				Effect.provideService(Clock.Clock, {
					currentTimeMillis: date === undefined ? clock.currentTimeMillis : Effect.succeed(Date.parse(date)),
					currentTimeMillisUnsafe: () => clock.currentTimeMillisUnsafe(),
					currentTimeNanos: clock.currentTimeNanos,
					currentTimeNanosUnsafe: () => clock.currentTimeNanosUnsafe(),
					monotonicTimeNanos: clock.monotonicTimeNanos,
					monotonicTimeNanosUnsafe: () => clock.monotonicTimeNanosUnsafe(),
					sleep: (duration) => clock.sleep(duration),
				}),
			);
		});
		return {
			alreadyPublished: (name: string, version: string) =>
				Effect.sync(() => {
					registry.alreadyPublished(name, version);
				}),
			blockCommit: hook.blockCommit,
			check: (base = "origin/main") => checkPlatform(root, base),
			close: () => github.close(1).pipe(Effect.provide(context)),
			failedComparison: (head: string) =>
				compareRelease(root, head).pipe(
					Effect.flip,
					Effect.map((failure) => failure._tag),
				),
			failedRun: () =>
				run().pipe(
					Effect.flip,
					Effect.map((failure) => failure._tag),
				),
			failMergeGroup: () =>
				Effect.map(git("rev-parse", "origin/release/next"), (head) => {
					api.state.queueRun = { conclusion: "failure", createdAt: now(), headSha: `merge-group-of-${head}`, status: "completed" };
					api.state.queued = false;
				}),
			failureMessage: () =>
				run().pipe(
					Effect.flip,
					Effect.map((failure) => `${failure._tag}: ${failure.message}`),
				),
			fixtureRegistry: () => Effect.succeed(registry.url),
			foreignMachine,
			git,
			otherMergeGroups: (count: number, bytes: number) =>
				Effect.sync(() => {
					for (let index = 0; index < count; index += 1) {
						api.state.otherQueueRuns.push({
							branch: `gh-readonly-queue/main/pr-${100 + index}-base`,
							conclusion: "success",
							createdAt: now(),
							headSha: `merge-group-${index}`,
							padding: bytes,
							status: "completed",
						});
					}
				}),
			preparePush: (before: string) => Effect.flatMap(git("rev-parse", "HEAD"), (head) => preparePublish(root, head, before)),
			publish: (before: string) =>
				Effect.gen(function* () {
					const head = yield* git("rev-parse", "HEAD");
					const published = yield* publishPackages(root, before);
					yield* publishNotes(root, "example/workspace", published, head);
				}).pipe(Effect.provide(context), Effect.match({ onFailure: (error) => error.message, onSuccess: () => undefined })),
			publishConfig: () => publishConfig(root),
			publishedFile: (name: string, path: string) => registry.file(name, path),
			publishedPackages: () => Effect.sync(registry.publications),
			publishNotes: (base: string) =>
				Effect.gen(function* () {
					const plan = yield* checkPlatform(root, base);
					yield* publishNotes(
						root,
						"example/workspace",
						plan.releases.map(({ name, to }) => ({ name, version: to })),
						yield* git("rev-parse", "HEAD"),
					);
				}).pipe(Effect.provide(context)),
			pushMain,
			queue: () =>
				Effect.sync(() => {
					api.state.queued = true;
				}),
			readGitHub: () => Effect.sync(() => structuredClone(api.state)),
			removeFromQueue: (conclusion: string | null) =>
				Effect.map(git("rev-parse", "origin/release/next"), (head) => {
					if (conclusion !== null) {
						api.state.queueRun = { conclusion, createdAt: now(), headSha: `merge-group-of-${head}`, status: "completed" };
					}
					api.state.queued = false;
					api.state.removedFromQueueAt = now();
				}),
			replyToSnapshot: (body: unknown, status: number) => server.scriptFault("graphql", { kind: "status", reply: { body, status } }),
			run,
			setCiRun: (status: string, conclusion: string | null = null) =>
				Effect.map(git("rev-parse", "origin/release/next"), (headSha) => {
					api.state.run = { conclusion, createdAt: now(), headSha, status };
				}),
			startRun: () =>
				run().pipe(
					Effect.forkScoped,
					Effect.map((fiber) => ({
						interrupt: () => Fiber.interrupt(fiber),
						result: () => Fiber.await(fiber).pipe(Effect.map((exit) => (Exit.hasInterrupts(exit) ? "interrupted" : "completed"))),
					})),
				),
			waitForCommit: hook.waiting,
		};
	},
});
