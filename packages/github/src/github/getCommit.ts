import { Effect } from "effect";
import { read } from "#github/read.ts";
import { CommitDetail } from "#gitSchemas.ts";
import type { GitHubState } from "#initializeGitHub.ts";
import { repository } from "#repositoryPaths.ts";

export function getCommit(state: GitHubState) {
	return Effect.fn("GitHub.getCommit")(function* (owner: string, repo: string, ref: string) {
		const response = yield* read(state)(`${repository(owner, repo)}/commits/${encodeURIComponent(ref)}`);
		return yield* response.decode(CommitDetail);
	});
}
