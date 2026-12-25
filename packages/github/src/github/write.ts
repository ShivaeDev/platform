import { Effect } from "effect";
import { HttpClientRequest } from "effect/http";
import { apiRequest } from "#apiRequest.ts";
import { GitHubConfig } from "#GitHubConfig.ts";
import type { GitHubState } from "#initializeGitHub.ts";
import { jsonResponse } from "#json.ts";
import { requests } from "#requests.ts";

export function write(state: GitHubState) {
	const request = requests(state);
	return Effect.fn("GitHub.write")(function* (method: "POST" | "PATCH" | "PUT" | "DELETE", path: string, body?: unknown) {
		const { apiUrl } = yield* GitHubConfig;
		const input = apiRequest(method, apiUrl, path);
		return jsonResponse(yield* request(body === undefined ? input : yield* HttpClientRequest.bodyJson(input, body)));
	});
}
