import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Config, DateTime, Effect, Layer, Option } from "effect";
import { FetchHttpClient } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import { TestClock } from "effect/testing";
import { GitHubConfig } from "@shivaedev/github/GitHubConfig.ts";
import { GitHubToken } from "@shivaedev/github/GitHubToken.ts";
import { GitHub } from "@shivaedev/github/github/service.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { checkPlatform } from "#release/check.ts";
import { releaseGitHub } from "#release/gitHub.ts";
import { maintainPullRequest } from "#release/maintainPullRequest.ts";
import { publishNotes } from "#release/publishNotes.ts";
import { publishPackages } from "#release/publishPackages.ts";
import { isolatedTools } from "#release/test-support/isolatedTools.ts";
import { releasePrApi } from "#release/test-support/prApi.ts";
import { releasePrRepository } from "#release/test-support/prRepository.ts";
import { foreignMachine, releaseRegistry } from "#release/test-support/registry.ts";

const REPOSITORY = "example/workspace";

export function changeset(name: string, bump: string, notes: string) {
	return `---\n"@shivaedev/${name}": ${bump}\n---\n\n${notes}\n`;
}

// The fake GitHub answers synchronously, so it reads the branch from the origin's loose ref: a push writes one, and the fixture turns automatic packing off.
function branchHead(origin: string) {
	const ref = join(origin, "refs/heads/release/next");
	return existsSync(ref) ? readFileSync(ref, "utf8").trim() : "";
}

function answered<A, E extends { readonly message: string }, R>(command: Effect.Effect<A, E, R>) {
	return Effect.catch(command, (error) => Effect.succeed(`failed: ${error.message}`));
}

const create = Effect.fn("ReleasePullRequest.create")(function* () {
	const repository = yield* releasePrRepository();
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
	return { ...repository, api, context, registry, server };
});

export const releasePullRequest = storyKit({
	clock: DateTime.makeUnsafe("2026-10-17T12:00:00.000Z"),
	create,
	inspect: ({ api }) => api.state,
	layer: isolatedTools,
	name: "Release pull request automation",
	stages: ["main"],
	verbs: ({ api, context, git, pushMain, registry, root, server }, story) => {
		// GitHub orders runs and queue events by time; each recorded event happens a minute after the one before.
		let minutes = 0;
		function now() {
			minutes += 1;
			return new Date(Date.UTC(2026, 11, 7, 13, minutes)).toISOString();
		}
		return {
			check: (base = "origin/main") => checkPlatform(root, base).pipe(Effect.as("valid"), answered),
			closes: () =>
				Effect.sync(() => {
					api.state.open = false;
				}),
			dayPasses: () => TestClock.adjust("1 day"),
			foreignMachine,
			gitHub: () => Effect.sync(() => structuredClone(api.state)),
			gitHubFails: () =>
				server.scriptFault("graphql", {
					kind: "status",
					reply: { body: { message: "unavailable" }, status: HttpStatus.fromLiteral("ServiceUnavailable") },
				}),
			main: () => git("rev-parse", "origin/main"),
			merges: Effect.fn("ReleasePullRequest.merges")(function* () {
				story.tell("the release merges");
				yield* git("switch", "main");
				yield* git("merge", "--squash", "origin/release/next");
				yield* git("commit", "-m", "Release approved versions");
				yield* git("push", "origin", "main");
				api.state.open = false;
			}),
			npmHas: (name: string, version: string) =>
				Effect.sync(() => {
					registry.add(name, version);
				}),
			onRelease: (path: string) => git("show", `origin/release/next:${path}`),
			publications: () => Effect.sync(() => [...registry.publications]),
			publish: (before: string) =>
				Effect.gen(function* () {
					story.tell("the publish workflow runs");
					const published = yield* publishPackages(root, before);
					yield* publishNotes(root, REPOSITORY, published, yield* git("rev-parse", "HEAD"));
					return "published";
				}).pipe(Effect.provide(context), answered),
			publishNotes: (packages: Readonly<Record<string, string>>) =>
				publishNotes(
					root,
					REPOSITORY,
					Object.entries(packages).map(([name, version]) => ({ name, version })),
					"0123456789abcdef",
				).pipe(Effect.provide(context)),
			pushMain: (path: string, text: string | undefined) => {
				story.tell(`main ${text === undefined ? "deletes" : "changes"} ${path}`);
				return pushMain(path, text);
			},
			queue: () =>
				Effect.sync(() => {
					api.state.queued = true;
				}),
			release: () => git("log", "-1", "--format=%H on %P", "origin/release/next"),
			releaseFiles: () => git("ls-tree", "-r", "--name-only", "origin/release/next"),
			removeFromQueue: () =>
				Effect.sync(() => {
					api.state.queued = false;
					api.state.removedFromQueueAt = now();
				}),
			run: () => {
				story.tell("the release PR workflow runs");
				return maintainPullRequest(root, releaseGitHub(REPOSITORY)).pipe(Effect.provide(context), answered);
			},
			setCiRun: (status: string, conclusion: string | null = null) =>
				Effect.map(git("rev-parse", "origin/release/next"), (headSha) => {
					api.state.run = { conclusion, createdAt: now(), headSha, status };
				}),
		};
	},
});
