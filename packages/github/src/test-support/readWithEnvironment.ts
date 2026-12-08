import { Config, ConfigProvider, Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { GitHubConfig } from "#GitHubConfig.ts";
import { GitHubToken } from "#GitHubToken.ts";
import { GitHub } from "#github/service.ts";
import { PullRequest } from "#test/fixtures.ts";

export type TokenVariable = "BOT_GITHUB_TOKEN" | "GH_TOKEN" | "GITHUB_TOKEN";

export function environmentToken(variable: TokenVariable) {
	return `${variable.toLowerCase().replaceAll("_", "-")}-value`;
}

export function readWithEnvironment(apiUrl: string, variables: readonly TokenVariable[], named?: TokenVariable) {
	const token = named === undefined ? GitHubToken.layer() : GitHubToken.layer(Config.option(Config.Redacted(named)));
	const layer = GitHub.layer.pipe(
		Layer.provide(Layer.mergeAll(FetchHttpClient.layer, token, Layer.succeed(GitHubConfig)({ apiUrl }))),
		Layer.provide(
			ConfigProvider.layer(ConfigProvider.fromEnvRecord(Object.fromEntries(variables.map((variable) => [variable, environmentToken(variable)])))),
		),
	);
	return Effect.flatMap(GitHub, (service) => service.read("/repos/acme/widgets/pulls/1"))
		.pipe(Effect.flatMap((response) => response.decode(PullRequest)))
		.pipe(Effect.provide(layer));
}
