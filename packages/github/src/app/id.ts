import { Effect } from "effect";
import { GitHubAppCredentials } from "#GitHubAppCredentials.ts";

export const appId = Effect.fn("GitHubApp.appId")(function* () {
	const { credentials } = yield* GitHubAppCredentials;
	return credentials.appId;
});
