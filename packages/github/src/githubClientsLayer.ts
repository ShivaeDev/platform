import { Cache, Context, Effect, Layer } from "effect";
import { HttpClient } from "effect/http";
import { appTokens } from "#adapters/appTokens.ts";
import { GitHubAppCredentials } from "#GitHubAppCredentials.ts";
import { GitHubClients } from "#GitHubClients.ts";
import { GitHubConfig } from "#GitHubConfig.ts";
import { GitHub } from "#github/service.ts";
import type { InstallationScope } from "#githubApp.ts";
import { type InstallationKey, installationKey } from "#installationKey.ts";

// An application graph that also builds GitHub.layer memoizes it, so a shared node would reuse that client and its token for every installation.
export const githubClientsLayer = Layer.effect(GitHubClients)(
	Effect.gen(function* () {
		const { credentials: supplied } = yield* GitHubAppCredentials;
		const credentials = { appId: supplied.appId, privateKey: supplied.privateKey };
		const http = yield* HttpClient.HttpClient;
		const config = yield* GitHubConfig;
		const environment = Layer.mergeAll(Layer.succeed(HttpClient.HttpClient)(http), Layer.succeed(GitHubConfig)(config));
		const app = yield* Layer.build(Layer.fresh(GitHub.layer).pipe(Layer.provide(appTokens(credentials)), Layer.provide(environment))).pipe(
			Effect.scoped,
			Effect.map((context) => Context.get(context, GitHub)),
		);
		const clients = yield* Cache.make({
			capacity: 100,
			lookup: ({ id, scope }: InstallationKey) =>
				Layer.build(
					Layer.fresh(GitHub.layer).pipe(
						Layer.provide(appTokens({ ...credentials, installationId: id, ...(scope === undefined ? {} : { scope }) })),
						Layer.provide(environment),
					),
				).pipe(
					Effect.scoped,
					Effect.map((context) => Context.get(context, GitHub)),
				),
			timeToLive: "30 minutes",
		});
		return {
			app,
			installation: (id: number, scope?: InstallationScope) => {
				const key = installationKey(id, scope);
				return Cache.get(clients, key).pipe(Effect.tap((client) => Cache.set(clients, key, client)));
			},
		};
	}),
);
