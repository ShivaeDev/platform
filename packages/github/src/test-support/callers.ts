import { NodeServices } from "@effect/platform-node";
import { ConfigProvider, Effect, FileSystem, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { ChildProcessSpawner } from "effect/process";
import { rewriteCommand } from "@shivaedev/test-kits/process/commands.ts";
import { GitHubConfig } from "#GitHubConfig.ts";
import { GitHubToken } from "#GitHubToken.ts";
import { GitHub } from "#github/service.ts";
import { githubApp } from "#githubApp.ts";
import { credentials, PERSONAL_TOKENS } from "#test/fakeGitHub.ts";

type Variables = Readonly<Record<string, string>>;

export const APP_VARIABLES = { "GITHUB_APP_ID": String(credentials.appId), "GITHUB_APP_PRIVATE_KEY": credentials.privateKey };
export const INSTALLED_VARIABLES = { ...APP_VARIABLES, "GITHUB_APP_INSTALLATION_ID": "7" };

function environment(variables: Variables) {
	return ConfigProvider.layer(ConfigProvider.fromEnvRecord(variables));
}

export function reaching(apiUrl: string, responseByteLimit?: number) {
	return Layer.mergeAll(
		FetchHttpClient.layer,
		Layer.succeed(GitHubConfig)({ apiUrl, ...(responseByteLimit === undefined ? {} : { responseByteLimit }) }),
	);
}

export function app(variables: Variables) {
	return (apiUrl: string) => githubApp().pipe(Layer.provide(environment(variables)), Layer.provide(reaching(apiUrl)));
}

export function appClient(variables: Variables) {
	return (apiUrl: string) => GitHub.layer.pipe(Layer.provide(app(variables)(apiUrl)), Layer.provide(reaching(apiUrl)));
}

export function script(variables: Variables, responseByteLimit?: number) {
	return (apiUrl: string) =>
		GitHub.layer.pipe(Layer.provide(GitHubToken.layer()), Layer.provide(environment(variables)), Layer.provide(reaching(apiUrl, responseByteLimit)));
}

const loginCommand = Effect.fnUntraced(function* (gh: "signed in" | "signed out" | "missing") {
	const fs = yield* FileSystem.FileSystem;
	const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
	const directory = yield* fs.makeTempDirectoryScoped();
	if (gh !== "missing") {
		const answer = gh === "signed in" ? `echo ${PERSONAL_TOKENS["gh login"]}` : "exit 1";
		yield* fs.writeFileString(`${directory}/gh`, `#!/bin/sh\n${answer}\n`);
		yield* fs.chmod(`${directory}/gh`, 0o700);
	}
	return ChildProcessSpawner.make((command) => spawner.spawn(rewriteCommand(command, { env: { "PATH": directory } })));
});

export function developer(gh: "signed in" | "signed out" | "missing", variables: Variables = {}) {
	return (apiUrl: string) =>
		GitHub.layer.pipe(
			Layer.provide(GitHubToken.layerOrCli()),
			Layer.provide(Layer.effect(ChildProcessSpawner.ChildProcessSpawner)(loginCommand(gh)).pipe(Layer.provide(NodeServices.layer))),
			Layer.provide(environment(variables)),
			Layer.provide(reaching(apiUrl)),
		);
}

type AppClient = ReturnType<ReturnType<typeof appClient>>;
type DeveloperClient = ReturnType<ReturnType<typeof developer>>;

export type Caller = (
	apiUrl: string,
) => Layer.Layer<Layer.Success<AppClient>, Layer.Error<AppClient> | Layer.Error<DeveloperClient>, Layer.Services<AppClient>>;
