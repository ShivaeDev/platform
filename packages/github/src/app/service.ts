import { Effect } from "effect";
import { defineService } from "@shivaedev/service/defineService.ts";
import { appId } from "#app/id.ts";
import { installation } from "#app/installation.ts";
import { GitHubAppCredentials } from "#GitHubAppCredentials.ts";
import { GitHubClients } from "#GitHubClients.ts";

export const GitHubApp = defineService({
	id: "@shivaedev/github/GitHubApp",
	initialize: Effect.void,
	methods: () => ({ appId, installation }),
	requires: [GitHubAppCredentials, GitHubClients],
});
