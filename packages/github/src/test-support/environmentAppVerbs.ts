import { ConfigProvider, type Context, Effect, Layer, Schema } from "effect";
import type { HttpClient } from "effect/http";
import { GitHubApp } from "#app/service.ts";
import type { GitHubConfig } from "#GitHubConfig.ts";
import { GitHub } from "#github/service.ts";
import { githubApp } from "#githubApp.ts";
import { PullRequest } from "#test/fixtures.ts";

const App = Schema.Struct({ slug: Schema.String });

export function environmentAppVerbs(
	environment: Layer.Layer<HttpClient.HttpClient | Context.Service.Identifier<typeof GitHubConfig>>,
	attempt: <A, E, R>(line: string, effect: Effect.Effect<A, E, R>) => Effect.Effect<A | string, never, R>,
) {
	function appFromEnvironment(variables: Record<string, string>) {
		return githubApp().pipe(Layer.provide(environment), Layer.provide(ConfigProvider.layer(ConfigProvider.fromEnvRecord(variables))));
	}
	function fromEnvironment(variables: Record<string, string>) {
		return GitHub.layer.pipe(Layer.provide(appFromEnvironment(variables)), Layer.provide(environment));
	}
	function configuredFrom(variables: Record<string, string>) {
		return Object.keys(variables).join(", ") || "no variables";
	}
	return {
		appIdFromEnvironment: (variables: Record<string, string>) =>
			attempt(
				`the App configured from ${configuredFrom(variables)} reports its App ID`,
				Effect.flatMap(GitHubApp, (app) => app.appId()).pipe(Effect.provide(appFromEnvironment(variables))),
			),
		buildAppWithEnvironment: (variables: Record<string, string>) =>
			attempt(
				`the App Layer configured from ${configuredFrom(variables)} is built`,
				Layer.build(appFromEnvironment(variables)).pipe(Effect.as("built"), Effect.scoped),
			),
		readAppWithEnvironment: (variables: Record<string, string>) =>
			attempt(
				`the App configured from ${configuredFrom(variables)} reads itself`,
				Effect.flatMap(GitHub, (service) => service.read("/app"))
					.pipe(Effect.flatMap((response) => response.decode(App)))
					.pipe(Effect.provide(fromEnvironment(variables))),
			),
		readWithEnvironment: (variables: Record<string, string>) =>
			attempt(
				`a client configured from ${configuredFrom(variables)} reads pull request 1`,
				Effect.flatMap(GitHub, (service) => service.read("/repos/acme/widgets/pulls/1"))
					.pipe(Effect.flatMap((response) => response.decode(PullRequest)))
					.pipe(Effect.provide(fromEnvironment(variables))),
			),
	};
}
