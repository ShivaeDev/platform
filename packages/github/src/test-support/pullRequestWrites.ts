import { Schema } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import type { FakeHttpRequest } from "@shivaedev/test-story/server/fakeHttpService.ts";
import type { PullRequestComment } from "#stickyCommentSchemas.ts";

export const BOT = "coverage[bot]";

const CommentBody = Schema.Struct({ body: Schema.String });

export function pullRequestWrites() {
	const state: { comments: (typeof PullRequestComment.Encoded)[] } = { comments: [] };
	function commentBody(request: FakeHttpRequest) {
		return Schema.decodeUnknownSync(Schema.fromJsonString(CommentBody))(request.body.toString());
	}
	return {
		routes: {
			comments: {
				path: "/repos/acme/widgets/issues/1/comments",
				reply: ({ query }: FakeHttpRequest) => {
					const page = Number(query.get("page") ?? 1);
					return {
						body: state.comments.slice((page - 1) * 2, page * 2),
						headers: page * 2 < state.comments.length ? { Link: `</repos/acme/widgets/issues/1/comments?page=${page + 1}>; rel="next"` } : {},
					};
				},
			},
			createComment: {
				method: "POST",
				path: "/repos/acme/widgets/issues/1/comments",
				reply: (request: FakeHttpRequest) => {
					const { body } = commentBody(request);
					const comment = { body, id: state.comments.length + 1, user: { login: BOT } };
					state.comments.push(comment);
					return { body: comment, status: HttpStatus.fromLiteral("Created") };
				},
			},
			editComment: {
				method: "PATCH",
				path: "/repos/acme/widgets/issues/comments/:id",
				reply: (request: FakeHttpRequest) => {
					const index = state.comments.findIndex(({ id }) => id === Number(request.params.id));
					const comment = state.comments[index];
					if (comment === undefined) {
						return { status: HttpStatus.fromLiteral("NotFound") };
					}
					const { body } = commentBody(request);
					state.comments[index] = { ...comment, body };
					return { body: state.comments[index] };
				},
			},
		},
		state,
	};
}
