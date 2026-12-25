import { ConfigProvider, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { GitHubConfig } from "#GitHubConfig.ts";
import { GitHubToken } from "#GitHubToken.ts";
import { GitHub } from "#github/service.ts";
import { githubApp } from "#githubApp.ts";
import { credentials } from "#test/fakeGitHub.ts";

type Variables = Readonly<Record<string, string>>;

export const APP_VARIABLES = { "GITHUB_APP_ID": String(credentials.appId), "GITHUB_APP_PRIVATE_KEY": credentials.privateKey };
export const INSTALLED_VARIABLES = { ...APP_VARIABLES, "GITHUB_APP_INSTALLATION_ID": "7" };

function environment(variables: Variables) {
	return ConfigProvider.layer(ConfigProvider.fromEnvRecord(variables));
}

export function reaching(apiUrl: string) {
	return Layer.mergeAll(FetchHttpClient.layer, Layer.succeed(GitHubConfig)({ apiUrl }));
}

export function app(variables: Variables) {
	return (apiUrl: string) => githubApp().pipe(Layer.provide(environment(variables)), Layer.provide(reaching(apiUrl)));
}

export function appClient(variables: Variables) {
	return (apiUrl: string) => GitHub.layer.pipe(Layer.provide(app(variables)(apiUrl)), Layer.provide(reaching(apiUrl)));
}

export function script(variables: Variables) {
	return (apiUrl: string) =>
		GitHub.layer.pipe(Layer.provide(GitHubToken.layer()), Layer.provide(environment(variables)), Layer.provide(reaching(apiUrl)));
}

type AppClient = ReturnType<ReturnType<typeof appClient>>;

export type Caller = (apiUrl: string) => Layer.Layer<Layer.Success<AppClient>, Layer.Error<AppClient>, Layer.Services<AppClient>>;
