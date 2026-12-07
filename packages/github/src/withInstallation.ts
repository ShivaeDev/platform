import { Effect } from "effect";
import { GitHubApp } from "#app/service.ts";
import { GitHub } from "#github/service.ts";
import type { InstallationScope } from "#githubApp.ts";

export function withInstallation<A, E, R>(installationId: number, effect: Effect.Effect<A, E, R>, options?: { readonly scope?: InstallationScope }) {
	return Effect.flatMap(GitHubApp, (app) =>
		Effect.flatMap(app.installation(installationId, options), (client) => Effect.provideService(effect, GitHub, client)),
	);
}
