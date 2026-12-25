import { Effect } from "effect";
import { apiRequest } from "#apiRequest.ts";
import { GitHubConfig } from "#GitHubConfig.ts";
import type { GitHubState } from "#initializeGitHub.ts";
import { jsonResponse } from "#json.ts";
import { requests } from "#requests.ts";

export function read(state: GitHubState) {
	const request = requests(state);
	return Effect.fn("GitHub.read")(function* (path: string, byteLimit?: number) {
		const { apiUrl } = yield* GitHubConfig;
		return jsonResponse(yield* request(apiRequest("GET", apiUrl, path), byteLimit));
	});
}
