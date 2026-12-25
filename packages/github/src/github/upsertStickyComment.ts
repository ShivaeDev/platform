import { Effect, Option, Schema, Stream } from "effect";
import { list } from "#github/list.ts";
import { write } from "#github/write.ts";
import type { GitHubState } from "#initializeGitHub.ts";
import { PullRequestComment } from "#PullRequestComment.ts";
import { repository } from "#repositoryPaths.ts";

export interface StickyComment {
	readonly appId: number;
	readonly body: string;
	readonly marker: string;
	readonly number: number;
	readonly owner: string;
	readonly repo: string;
}

export function upsertStickyComment(state: GitHubState) {
	return Effect.fn("GitHub.upsertStickyComment")(function* ({ appId, body, marker, number, owner, repo }: StickyComment) {
		const hiddenMarker = `<!-- ${marker} -->`;
		const root = `${repository(owner, repo)}/issues`;
		const pages = yield* list(state)(`${root}/${number}/comments`);
		const existing = yield* pages.pipe(
			Stream.mapEffect((page) => page.decode(Schema.Array(PullRequestComment))),
			Stream.flatMap(Stream.fromIterable),
			Stream.filter(
				(comment) => comment.body.startsWith(hiddenMarker) && comment.performedViaGithubApp?.id === appId && comment.user?.type === "Bot",
			),
			Stream.runHead,
		);
		const payload = { body: `${hiddenMarker}\n${body}` };
		const response = yield* Option.isSome(existing)
			? write(state)("PATCH", `${root}/comments/${existing.value.id}`, payload)
			: write(state)("POST", `${root}/${number}/comments`, payload);
		return yield* response.decode(PullRequestComment);
	});
}
