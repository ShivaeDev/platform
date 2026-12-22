import * as HttpStatus from "effect/http/HttpStatus";
import type { FakeHttpReply } from "@shivaedev/test-story/server/fakeHttpService.ts";
import type { PullRequestComment } from "#stickyCommentSchemas.ts";
import { github } from "#test/github.ts";

export function pullRequestHasComments(description: string, comments: readonly (typeof PullRequestComment.Encoded)[]) {
	return github.trait("github", `pull request 1 already has ${description}`, ({ writes }) => {
		writes.comments = [...comments];
	});
}

export function commentWriteRefused(message: string, headers: FakeHttpReply["headers"] = {}) {
	return github.trait("github", `GitHub refuses new comments on pull request 1 with 403 "${message}"`, function* ({ server }) {
		yield* server.scriptFault("createComment", {
			kind: "status",
			reply: { body: { message }, headers, status: HttpStatus.fromLiteral("Forbidden") },
		});
	});
}
