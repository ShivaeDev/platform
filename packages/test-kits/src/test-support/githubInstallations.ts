import { Config, Effect, Layer, Redacted, Schema } from "effect";
import { FetchHttpClient, HttpClient } from "effect/http";
import { TestClock } from "effect/testing";
import { GitHubApp } from "@shivaedev/github/app/service.ts";
import { GitHubConfig } from "@shivaedev/github/GitHubConfig.ts";
import { GitHub } from "@shivaedev/github/github/service.ts";
import { githubApp, type InstallationScope } from "@shivaedev/github/githubApp.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { fakeGitHubApp } from "#github/fake.ts";

const Installed = Schema.Struct({ installation: Schema.Number });
const Scoped = Schema.Struct({ scope: Schema.Unknown });
const SCOPES = {
	"issue writer on repository 42": { permissions: { issues: "write", metadata: "read" }, repositoryIds: [42] },
	"widgets reader": { permissions: { contents: "read" }, repositories: ["widgets"] },
} satisfies Record<string, InstallationScope>;

export const githubInstallations = storyKit({
	*create() {
		const provider = yield* fakeGitHubApp({
			installations: [7],
			routes: ({ installationOf, installationToken, scopeOf }) => ({
				repositories: {
					guard: installationToken,
					path: "/installation/repositories",
					reply: (request) => ({ body: { installation: installationOf(request) } }),
				},
				scope: {
					path: "/installation/scope",
					reply: (request) => ({ body: { scope: scopeOf(request) ?? "no live token" } }),
				},
			}),
			suspended: [8],
			tokenLifetime: "10 minutes",
		});
		const app = { appId: provider.credentials.appId, privateKey: Redacted.make(provider.credentials.privateKey) };
		const transport = Layer.mergeAll(FetchHttpClient.layer, Layer.succeed(GitHubConfig)({ apiUrl: provider.server.url }));
		const installations = yield* Layer.build(githubApp(Config.succeed(app)).pipe(Layer.provide(transport)));
		const scoped = {
			"issue writer on repository 42": yield* Layer.build(
				GitHub.layer.pipe(
					Layer.provide(githubApp(Config.succeed({ ...app, installationId: 7, scope: SCOPES["issue writer on repository 42"] }))),
					Layer.provide(transport),
				),
			),
			"widgets reader": yield* Layer.build(
				GitHub.layer.pipe(
					Layer.provide(githubApp(Config.succeed({ ...app, installationId: 7, scope: SCOPES["widgets reader"] }))),
					Layer.provide(transport),
				),
			),
		};
		return { installations, provider, scoped };
	},
	inspect: ({ provider }) => ({
		github: provider.server.requests.map(({ method, path, status }) => ({ method, path, status })),
		tokenRequests: provider.state.tokenRequests,
	}),
	name: "GitHub App installations",
	stages: ["github"],
	verbs: ({ installations, provider, scoped }, story) => {
		provider.server.narrate(story.tell);
		return {
			exchangeStatuses: () =>
				Effect.sync(() => provider.server.requests.filter(({ path }) => path.endsWith("/access_tokens")).map(({ status }) => status)),
			minutesPass: (minutes: number) => {
				story.tell(`${minutes} minutes pass`);
				return TestClock.adjust(`${minutes} minutes`);
			},
			readAs: (installationId: number) => {
				story.tell(`the application reads installation ${installationId}'s repositories`);
				return Effect.flatMap(GitHubApp, (app) => app.installation(installationId))
					.pipe(Effect.flatMap((client) => Effect.provideService(readInstalled("/installation/repositories", Installed), GitHub, client)))
					.pipe(
						Effect.provide(installations),
						Effect.map(({ installation }) => `read as installation ${installation}`),
						Effect.catchTag("GitHubAppError", (failure) => Effect.succeed(failure.message)),
					);
			},
			readWithScope: (scope: keyof typeof SCOPES) => {
				story.tell(`the application reads installation 7's repositories as the ${scope}`);
				return readInstalled("/installation/repositories", Installed).pipe(
					Effect.provide(scoped[scope]),
					Effect.map(({ installation }) => `read as installation ${installation}`),
					Effect.catchTag("GitHubAppError", (failure) => Effect.succeed(failure.message)),
				);
			},
			replayedTokenScope: () => {
				story.tell("a stale copy of the first installation token asks for its scope");
				return HttpClient.get(`${provider.server.url}/installation/scope`, {
					headers: { authorization: `Bearer ${provider.credentials.tokenPrefix}-1` },
				}).pipe(
					Effect.flatMap((response) => response.json),
					Effect.map((body) => Schema.decodeUnknownSync(Scoped)(body).scope),
					Effect.provide(FetchHttpClient.layer),
					Effect.orDie,
				);
			},
			replaysFirstToken: () => {
				story.tell("a stale copy of the first installation token reads installation 7's repositories");
				return HttpClient.get(`${provider.server.url}/installation/repositories`, {
					headers: { authorization: `Bearer ${provider.credentials.tokenPrefix}-1` },
				}).pipe(
					Effect.map(({ status }) => status),
					Effect.provide(FetchHttpClient.layer),
					Effect.orDie,
				);
			},
			repositoryReads: () =>
				Effect.sync(() =>
					provider.server.requests
						.filter(({ path }) => path === "/installation/repositories")
						.map(({ headers, status }) => `${tokenName(provider.credentials.tokenPrefix, headers.authorization)}: ${status}`),
				),
			revoke: (installationId: number) => {
				story.tell(`GitHub revokes installation ${installationId}'s tokens`);
				return provider.revoke(installationId);
			},
			scopeAs: (scope: keyof typeof SCOPES) => {
				story.tell(`the application asks which scope its token carries as the ${scope}`);
				return readInstalled("/installation/scope", Scoped).pipe(
					Effect.provide(scoped[scope]),
					Effect.map((body) => body.scope),
				);
			},
			setTokenLifetime: (minutes: number) => {
				story.tell(`GitHub's installation tokens now last ${minutes} minutes`);
				return provider.setTokenLifetime(`${minutes} minutes`);
			},
			suspend: (installationId: number) => {
				story.tell(`GitHub suspends installation ${installationId}`);
				return provider.suspend(installationId);
			},
			tokenRequests: () => Effect.sync(() => [...provider.state.tokenRequests]),
			unsuspend: (installationId: number) => {
				story.tell(`GitHub lifts installation ${installationId}'s suspension`);
				return provider.unsuspend(installationId);
			},
		};
	},
});

function tokenName(prefix: string, authorization: string | undefined) {
	return String(authorization).replace(`Bearer ${prefix}-`, "installation token ");
}

function readInstalled<TSchema extends Schema.Constraint>(path: string, schema: TSchema) {
	return Effect.flatMap(GitHub, (github) => github.read(path)).pipe(Effect.flatMap((response) => response.decode(schema)));
}
