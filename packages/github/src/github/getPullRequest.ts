import { Effect } from "effect";
import { read } from "#github/read.ts";
import type { GitHubState } from "#initializeGitHub.ts";
import { repository } from "#repositoryPaths.ts";
import { PullRequest } from "#repositorySchemas.ts";

export function getPullRequest(state: GitHubState) {
	return Effect.fn("GitHub.getPullRequest")(function* (owner: string, repo: string, number: number, byteLimit?: number) {
		return yield* Effect.flatMap(read(state)(`${repository(owner, repo)}/pulls/${number}`, byteLimit), (page) => page.decode(PullRequest));
	});
}
