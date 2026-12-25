import { Effect } from "effect";
import { decodePages } from "#decodePages.ts";
import { list } from "#github/list.ts";
import type { GitHubState } from "#initializeGitHub.ts";
import { pathWithQuery, type Query, repository } from "#repositoryPaths.ts";
import { Issue } from "#repositorySchemas.ts";

export function listIssues(state: GitHubState) {
	return Effect.fn("GitHub.listIssues")(function* (owner: string, repo: string, options?: { readonly query?: Query }) {
		return decodePages(yield* list(state)(pathWithQuery(`${repository(owner, repo)}/issues`, options?.query)), Issue);
	});
}
