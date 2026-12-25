import { Effect } from "effect";
import { read } from "#github/read.ts";
import type { GitHubState } from "#initializeGitHub.ts";
import { repository } from "#repositoryPaths.ts";
import { Issue } from "#repositorySchemas.ts";

export function getIssue(state: GitHubState) {
	return Effect.fn("GitHub.getIssue")(function* (owner: string, repo: string, number: number) {
		const response = yield* read(state)(`${repository(owner, repo)}/issues/${number}`);
		return yield* response.decode(Issue);
	});
}
