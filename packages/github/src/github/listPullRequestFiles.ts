import { Effect } from "effect";
import { decodePages } from "#decodePages.ts";
import { list } from "#github/list.ts";
import type { GitHubState } from "#initializeGitHub.ts";
import { pathWithQuery, repository } from "#repositoryPaths.ts";
import { PullRequestFile } from "#repositorySchemas.ts";

export function listPullRequestFiles(state: GitHubState) {
	return Effect.fn("GitHub.listPullRequestFiles")(function* (owner: string, repo: string, number: number) {
		return decodePages(yield* list(state)(pathWithQuery(`${repository(owner, repo)}/pulls/${number}/files`)), PullRequestFile);
	});
}
