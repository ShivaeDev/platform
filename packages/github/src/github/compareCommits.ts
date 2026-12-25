import { Effect } from "effect";
import { read } from "#github/read.ts";
import { Comparison } from "#gitSchemas.ts";
import type { GitHubState } from "#initializeGitHub.ts";
import { repository } from "#repositoryPaths.ts";

export function compareCommits(state: GitHubState) {
	return Effect.fn("GitHub.compareCommits")(function* (owner: string, repo: string, base: string, head: string) {
		const response = yield* read(state)(`${repository(owner, repo)}/compare/${encodeURIComponent(base)}...${encodeURIComponent(head)}`);
		return yield* response.decode(Comparison);
	});
}
