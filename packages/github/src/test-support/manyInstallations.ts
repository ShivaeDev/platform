import { Config, Effect, Layer, Redacted, Schema } from "effect";
import { FetchHttpClient } from "effect/http";
import * as TestClock from "effect/testing/TestClock";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { GitHubConfig } from "#GitHubConfig.ts";
import { GitHub } from "#github/service.ts";
import type { InstallationScope } from "#githubApp.ts";
import { githubApp } from "#githubApp.ts";
import { read } from "#read.ts";
import { APP_ID, PRIVATE_KEY } from "#test/appFixture.ts";
import { appServer } from "#test/appServer.ts";
import { answered } from "#test/outcome.ts";
import { withInstallation } from "#withInstallation.ts";

const TokenScope = Schema.Struct({ scope: Schema.Unknown });
const Repositories = Schema.Struct({ repositories: Schema.Array(Schema.Struct({ id: Schema.Number, name: Schema.String })) });

export const manyInstallations = storyKit({
	*create() {
		const { server } = yield* appServer;
		const context = yield* Layer.build(
			githubApp(Config.succeed({ appId: APP_ID, privateKey: Redacted.make(PRIVATE_KEY) })).pipe(
				Layer.provide(FetchHttpClient.layer),
				Layer.provide(Layer.succeed(GitHubConfig)({ apiUrl: server.url })),
			),
		);
		return { context, server };
	},
	inspect: ({ server }) => ({ requests: server.requests.map(({ path, status }) => `${path}: ${status}`) }),
	name: "one App with many installations",
	stages: ["github"],
	verbs: ({ context, server }, story) => {
		server.narrate(story.tell);
		return {
			exchangeTally: () =>
				Effect.sync(() => {
					const tally: Record<string, number> = {};
					for (const request of server.requests.filter(({ path }) => path.endsWith("/access_tokens"))) {
						const id = request.params.installationId ?? "unknown";
						tally[id] = (tally[id] ?? 0) + 1;
					}
					return tally;
				}),
			readBesideAppClient: (installationId: number) => {
				story.tell(`an application graph that also provides the App's own GitHub client reads installation ${installationId}'s repositories`);
				const app = githubApp(Config.succeed({ appId: APP_ID, privateKey: Redacted.make(PRIVATE_KEY) }));
				const graph = Layer.merge(app, GitHub.layer.pipe(Layer.provide(app))).pipe(
					Layer.provide(FetchHttpClient.layer),
					Layer.provide(Layer.succeed(GitHubConfig)({ apiUrl: server.url })),
				);
				return answered(withInstallation(installationId, read("/installation/repositories", Repositories)).pipe(Effect.provide(graph)));
			},
			readRepositories: (installationId: number) => {
				story.tell(`installation ${installationId} reads its repositories`);
				return answered(withInstallation(installationId, read("/installation/repositories", Repositories)).pipe(Effect.provide(context)));
			},
			readScope: (installationId: number, scope?: InstallationScope) => {
				story.tell(
					`installation ${installationId} asks which scope its ${scope === undefined ? "full-access" : JSON.stringify(scope)} token carries`,
				);
				return answered(
					withInstallation(installationId, read("/installation/scope", TokenScope), scope === undefined ? undefined : { scope }).pipe(
						Effect.map(({ scope: carried }) => carried),
						Effect.provide(context),
					),
				);
			},
			readTogether: (installationIds: readonly number[]) => {
				story.tell(`installations ${installationIds.join(", ")} read their repositories concurrently`);
				return answered(
					Effect.all(
						installationIds.map((id) => withInstallation(id, read("/installation/repositories", Repositories))),
						{ concurrency: "unbounded" },
					).pipe(Effect.provide(context)),
				);
			},
			repositoryRequests: () =>
				Effect.sync(() =>
					server.requests
						.filter(({ path }) => path === "/installation/repositories")
						.map(({ headers, status }) => ({ etag: headers["if-none-match"] ?? "none", status })),
				),
			timePasses: (minutes: number) => {
				story.tell(`${minutes} minutes pass without installation requests`);
				return TestClock.adjust(`${minutes} minutes`);
			},
			tokenExchanges: () =>
				Effect.sync(() =>
					server.requests
						.filter(({ path }) => path.endsWith("/access_tokens"))
						.map(({ params, status }) => ({ installation: Number(params.installationId), status })),
				),
		};
	},
});

export const rejectsNextRead = manyInstallations.trait("github", "GitHub rejects the next repository read with 401", function* ({ server }) {
	yield* server.scriptFault("installedRepositories", { kind: "status", reply: { body: { message: "Bad credentials" }, status: 401 } });
});

export const limitsNextRead = manyInstallations.trait("github", "GitHub limits the next repository read for 120 seconds", function* ({ server }) {
	yield* server.scriptFault("installedRepositories", {
		kind: "status",
		reply: { body: { message: "secondary rate limit" }, headers: { "retry-after": "120" }, status: 429 },
	});
});

export const refusesNextExchange = manyInstallations.trait("github", "GitHub refuses the next token exchange", function* ({ server }) {
	yield* server.scriptFault("token", { kind: "status", reply: { status: 401 } });
});

export const bothInstallationsUsed = manyInstallations.trait(
	"github",
	"installations 7 and 8 have already read their repositories",
	function* ({ context }) {
		for (const installation of [7, 8]) {
			yield* withInstallation(installation, read("/installation/repositories", Repositories)).pipe(Effect.provide(context));
		}
	},
);

export const limitsNextExchange = manyInstallations.trait("github", "GitHub limits the next token exchange for 120 seconds", function* ({ server }) {
	yield* server.scriptFault("token", {
		kind: "status",
		reply: { body: { message: "secondary rate limit" }, headers: { "retry-after": "120" }, status: 429 },
	});
});
