import { Config, Effect, Layer, Option, Schema } from "effect";
import { appTokens } from "#adapters/appTokens.ts";
import { GitHubApp } from "#app/service.ts";
import type { AppCredentials } from "#appJwt.ts";
import { GitHubAppCredentials } from "#GitHubAppCredentials.ts";
import { githubClientsLayer } from "#githubClientsLayer.ts";

export interface InstallationScope {
	readonly permissions?: Readonly<Record<string, "read" | "write" | "admin">>;
	readonly repositories?: readonly string[];
	readonly repositoryIds?: readonly number[];
}

export type GitHubAppOptions = AppCredentials &
	(
		| { readonly installationId: number; readonly scope?: InstallationScope }
		| { readonly owner: string; readonly repository: string; readonly scope?: InstallationScope }
		| { readonly installationId?: never; readonly owner?: never; readonly repository?: never; readonly scope?: never }
	);

// GitHub numbers Apps and installations from 1, so text, zero or a negative ID can only be a configuration mistake.
const PositiveId = Schema.Int.check(Schema.isGreaterThan(0));

const environmentApp = Config.all({
	appId: Config.schema(PositiveId, "GITHUB_APP_ID"),
	installationId: Config.option(Config.schema(PositiveId, "GITHUB_APP_INSTALLATION_ID")),
	privateKey: Config.Redacted("GITHUB_APP_PRIVATE_KEY"),
});

const environmentOptions: Config.Config<GitHubAppOptions> = Config.map(environmentApp, ({ appId, installationId, privateKey }) =>
	Option.match(installationId, { onNone: () => ({ appId, privateKey }), onSome: (id) => ({ appId, installationId: id, privateKey }) }),
);

export function githubApp(config: Config.Config<GitHubAppOptions> = environmentOptions) {
	return Layer.unwrap(
		Effect.map(config, (options) =>
			Layer.merge(
				appTokens(options),
				GitHubApp.layer.pipe(Layer.provide(githubClientsLayer), Layer.provide(Layer.succeed(GitHubAppCredentials)({ credentials: options }))),
			),
		),
	);
}
