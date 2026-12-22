import { Config, Effect, Fiber, Layer, Option } from "effect";
import { FetchHttpClient } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import { GitHubConfig } from "@shivaedev/github/GitHubConfig.ts";
import { GitHubToken } from "@shivaedev/github/GitHubToken.ts";
import { GitHub } from "@shivaedev/github/github/service.ts";
import { fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { randomDraw } from "@shivaedev/test-story/server/randomDraw.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { passes, untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { ASKS_EVERY, awaitPackedArchives } from "#ci/awaitPackedArchives.ts";

const create = Effect.fn("PackedRun.create")(function* () {
	const run: { artifacts: { id: number; name: string }[]; conclusion: string | null } = {
		artifacts: [{ id: 7, name: "coverage-tests-1" }],
		conclusion: null,
	};
	const server = yield* fakeHttpService({
		routes: {
			artifacts: { path: "/repos/example/workspace/actions/runs/12/artifacts", reply: () => ({ body: { artifacts: run.artifacts } }) },
			jobs: {
				path: "/repos/example/workspace/actions/runs/12/jobs",
				reply: () => ({
					body: {
						jobs: [
							{ conclusion: "success", name: "lint" },
							{ conclusion: run.conclusion, name: "packed consumers" },
						],
					},
				}),
			},
		},
	});
	const context = yield* Layer.build(
		GitHub.layer.pipe(
			Layer.provide(
				Layer.mergeAll(FetchHttpClient.layer, GitHubToken.layer(Config.succeed(Option.none())), Layer.succeed(GitHubConfig)({ apiUrl: server.url })),
			),
		),
	);
	const starter: { waiting: Effect.Effect<string> } = { waiting: Effect.die(new Error("no packed starter waits yet")) };
	return { context, run, server, starter };
});

export const packedRun = storyKit({
	create,
	inspect: ({ run }) => run,
	name: "packed archives of a CI run",
	stages: [],
	verbs: ({ context, run, server, starter }, story) => ({
		aSecondPasses: () => {
			story.tell("a second passes");
			return passes("1 second", starter.waiting);
		},
		fiveSecondsPass: () => {
			story.tell("five seconds pass");
			return passes(ASKS_EVERY, starter.waiting);
		},
		gitHubFailsOnce: () =>
			server.scriptFault("jobs", {
				kind: "status",
				reply: { body: { message: "unavailable" }, status: HttpStatus.fromLiteral("ServiceUnavailable") },
			}),
		packingJobEnds: (conclusion: string) =>
			Effect.sync(() => {
				story.tell(`the packing job ends with ${conclusion}`);
				run.conclusion = conclusion;
			}),
		starterGets: () => starter.waiting,
		starterWaits: Effect.fn("PackedRun.starterWaits")(function* () {
			story.tell("a packed starter waits for the archives");
			const fiber = yield* awaitPackedArchives("example/workspace", "12").pipe(
				Effect.map((upload) => `artifact ${upload}`),
				Effect.catch((error) => Effect.succeed(`failed: ${error.message}`)),
				Effect.provide(context),
				Effect.provide(randomDraw(0.5)),
				Effect.forkScoped,
			);
			starter.waiting = Fiber.join(fiber);
		}),
		untilStarterAsksAgainLater: () => untilTimer(ASKS_EVERY),
		untilStarterRetries: () => untilTimer("1 second"),
		uploadsArchives: (id: number) =>
			Effect.sync(() => {
				story.tell(`the packing job uploads the archives as artifact ${id}`);
				run.artifacts.push({ id, name: "packages-0123abc-1" });
			}),
	}),
});
