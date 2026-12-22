import type { GitHubResponse } from "#GitHubResponse.ts";

export interface GitHubPage extends GitHubResponse {
	readonly hasNext: boolean;
}
