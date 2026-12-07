import { Effect } from "effect";
import { GitHubClients } from "#GitHubClients.ts";
import type { InstallationScope } from "#githubApp.ts";
export const installation = Effect.fn("GitHubApp.installation")(function* (id: number, options?: { readonly scope?: InstallationScope }) {
	const clients = yield* GitHubClients;
	return yield* clients.installation(id, options?.scope);
});
