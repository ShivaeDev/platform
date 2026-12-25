import { Effect } from "effect";
import { read } from "#github/read.ts";
import type { GitHubState } from "#initializeGitHub.ts";
import { repository } from "#repositoryPaths.ts";
import { PullRequest } from "#repositorySchemas.ts";

export function getPullRequest(state: GitHubState) {
	return Effect.fn("GitHub.getPullRequest")(function* (owner: string, repo: string, number: number) {
		const response = yield* read(state)(`${repository(owner, repo)}/pulls/${number}`);
		return yield* response.decode(PullRequest);
	});
}
